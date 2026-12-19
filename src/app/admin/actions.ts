"use server";
import { cookies } from "next/headers";
import { updateTag, revalidatePath } from "next/cache";
import { env } from "node:process";
import { auth, access, identity } from "./auth";
import { inspect, read, undo, linked } from "./importer";
import { fields, tables, urlKey, date, type Table } from "./model";
export async function session(_: string, f: FormData) {
  const jar = await cookies();
  const op = f.get("op");
  const email = String(f.get("email") || "").trim();
  const password = String(f.get("password") || "");
  const code = String(f.get("code") || "");
  try {
    if (op === "logout") {
      jar.delete({ name: "editor", path: "/admin" });
      revalidatePath("/admin");
      return "";
    }
    let result;
    if (op === "login" || op === "accept") {
      if (
        !/^\S+@\S+\.\S+$/.test(email) ||
        email.length > 254 ||
        !password ||
        password.length > 256
      )
        throw Error();
      if (op === "accept") {
        if (!/^\d{6,10}$/.test(code) || password.length < 12) throw Error();
        result = await auth("verify", { type: "invite", email, token: code });
        const { publicSettings } = await import("@/lib/env");
        const { url, key } = publicSettings();
        if (
          !(
            await fetch(url + "/auth/v1/user", {
              method: "PUT",
              headers: {
                apikey: key,
                Authorization: "Bearer " + result.access_token,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ password }),
              redirect: "error",
            })
          ).ok
        )
          throw Error();
      } else
        result = await auth("token?grant_type=password", { email, password });
    } else {
      const u = await identity();
      if (!u) throw Error();
      await access(async () => true, false);
      if (op === "enroll" && !u.factor) {
        const data = await auth(
          "factors",
          { factor_type: "totp", friendly_name: "Editorial " + Date.now() },
          u.token,
        );
        return (
          "Authenticator setup key " + data.totp.secret + " • Factor " + data.id
        );
      }
      const factor = u.factor || String(f.get("factor"));
      if (!/^[\da-f-]{36}$/.test(factor) || !/^\d{6}$/.test(code))
        throw Error();
      const path = "factors/" + factor;
      const challenge = await auth(path + "/challenge", {}, u.token);
      result = await auth(
        path + "/verify",
        { challenge_id: challenge.id, code },
        u.token,
      );
    }
    if (!result.access_token) throw Error();
    jar.set("editor", result.access_token, {
      httpOnly: true,
      secure: !/^http:\/\/(127\.0\.0\.1|localhost):/.test(
        env.NEXT_PUBLIC_SUPABASE_URL || "",
      ),
      sameSite: "strict",
      path: "/admin",
      maxAge: Math.min(3600, result.expires_in || 3600),
    });
    revalidatePath("/admin");
    return "";
  } catch {
    return "Access denied. Check credentials and try again.";
  }
}
export async function change(_: string, f: FormData) {
  const op = String(f.get("op")),
    t = String(f.get("table")) as Table,
    id = String(f.get("id") || "");
  try {
    const message = await access(async (db, admin) => {
      if (op === "invite") {
        const email = String(f.get("email")).trim();
        if (
          !admin ||
          !env.SUPABASE_SERVICE_ROLE_KEY ||
          !/^\S+@\S+\.\S+$/.test(email) ||
          email.length > 254
        )
          throw Error();
        const invited = await auth(
          "invite",
          { email },
          env.SUPABASE_SERVICE_ROLE_KEY,
        );
        await db.query(
          "insert into user_roles(user_id,role) values($1,'editor')",
          [invited.id],
        );
        return "Invitation sent.";
      }
      if (op === "undo") {
        const result = await undo(db, id);
        return `Removed ${result.removed.length}. Preserved ${result.kept.length}.`;
      }
      if (!tables.includes(t) || (id && !/^\d+$/.test(id))) throw Error();
      await db.query("select pg_advisory_xact_lock(612008)");
      const pk = t === "jurisdiction_profiles" ? "jurisdiction_id" : "id";
      const state =
        t === "developments"
          ? "review_status='published'"
          : t !== "sources"
            ? "is_published"
            : "false";
      if (id) {
        const row = (
          await db.query(
            `select xmin::text as revision,${state} as live from ${t} where ${pk}=$1 for update`,
            [id],
          )
        ).rows[0];
        if (
          !row ||
          row.revision !== f.get("revision") ||
          row.live !== (op === "withdraw")
        )
          throw Error();
        if (op === "delete") {
          if (await linked(db, t, id)) throw Error();
          await db.query(`delete from ${t} where ${pk}=$1`, [id]);
          return "Deleted.";
        }
        if (
          state !== "false" &&
          ["publish", "withdraw", "review"].includes(op)
        ) {
          if (t === "policies" && op === "publish") {
            const blocked = await db.query(
              `select 1 from policies p where p.id=$1 and (
not exists(select 1 from jurisdictions where id=p.jurisdiction_id and is_published)
or exists(select 1 from authorities a join jurisdictions j on j.id=a.jurisdiction_id
where (a.id=p.lead_authority_id or a.id in (select authority_id from policy_authorities where policy_id=p.id))
and not (a.is_published and j.is_published))
or exists(select 1 from policy_topics pt join topics t on t.id=pt.topic_id where pt.policy_id=p.id and not t.is_published))`,
              [id],
            );
            if (blocked.rowCount)
              return "Publish the linked jurisdiction, authorities and topics first.";
          }
          if (t === "developments")
            await db.query(
              "update developments set review_status=$1,reviewed_by=auth.uid(),reviewed_at=now() where id=$2",
              [
                op === "publish"
                  ? "published"
                  : op === "review"
                    ? "in_review"
                    : "draft",
                id,
              ],
            );
          else if (op !== "review")
            await db.query(`update ${t} set is_published=$1 where ${pk}=$2`, [
              op === "publish",
              id,
            ]);
          else throw Error();
          return "Review state updated.";
        }
      }
      if (op !== "save") throw Error();
      const data = JSON.parse(String(f.get("data")));
      const keys = fields[t]
        .split(" ")
        .filter((k) => Object.hasOwn(data, k) && !(id && k === pk));
      if (!keys.length || Object.keys(data).length !== keys.length)
        throw Error();
      const vals = keys.map((k) => {
        const v = data[k];
        if (v === null || v === "") return null;
        if (k.endsWith("_id") && !/^[1-9][0-9]*$/.test(String(v)))
          throw Error();
        if (
          ["lng", "lat"].includes(k) &&
          (!Number.isFinite(Number(v)) ||
            Math.abs(Number(v)) > (k === "lng" ? 180 : 90))
        )
          throw Error();
        if (
          !["number", "string", "boolean"].includes(typeof v) ||
          String(v).length > 20000 ||
          !String(v).trim()
        )
          throw Error();
        if (
          (/url$|website/.test(k) && !urlKey(String(v))) ||
          (k.endsWith("_on") && !date(String(v))) ||
          (k === "slug" && !/^[a-z0-9-]+$/.test(v))
        )
          throw Error();
        return v;
      });
      if (id)
        await db.query(
          `update ${t} set ${keys.map((k, i) => k + "=$" + (i + 1))} where ${pk}=$${keys.length + 1}`,
          [...vals, id],
        );
      else
        await db.query(
          `insert into ${t} (${keys}) values (${keys.map((_, i) => "$" + (i + 1))})`,
          vals,
        );
      return "Saved.";
    });
    updateTag("public-policies");
    revalidatePath("/admin");
    return message;
  } catch {
    return "Change refused. Check access, fields, publication state and linked records.";
  }
}
export async function upload(f: FormData): Promise<{
  headers?: string[];
  error?: string;
  proof?: string;
  count?: number;
  outcomes?: Awaited<ReturnType<typeof inspect>>["outcomes"];
}> {
  try {
    return await access(async (db) => {
      const file = await read(f.get("file") as File);
      if (!f.has("map")) return { headers: file.headers };
      const result = await inspect(
        db,
        file,
        JSON.parse(String(f.get("map"))),
        JSON.parse(String(f.get("aliases"))),
        String(f.get("proof") || ""),
      );
      if (result.count) revalidatePath("/admin");
      return { headers: file.headers, ...result };
    });
  } catch {
    return {
      error:
        "File, mapping or access invalid. Check limits and remove formulas.",
    };
  }
}
