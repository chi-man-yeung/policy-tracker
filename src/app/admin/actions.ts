"use server";
import { cookies } from "next/headers";
import { updateTag, revalidatePath } from "next/cache";
import { env } from "node:process";
import { auth, access, identity } from "./auth";
import { inspect, read, mergeClassifier } from "./importer";
import {
  fields,
  tables,
  urlKey,
  date,
  publicationInput,
  type Table,
} from "./model";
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
    const message = await access(async (desk, admin) => {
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
        return desk<string>("invite", { invited: invited.id });
      }
      if (op === "undo") return desk<string>("undo", { id });
      if (
        !tables.includes(t) ||
        !["save", "delete", "publish", "withdraw", "review"].includes(op) ||
        (id && !/^\d+$/.test(id))
      )
        throw Error();
      const payload = { table: t, id, revision: f.get("revision") };
      if (op !== "save") return desk<string>(op, payload);
      const pk = t === "jurisdiction_profiles" ? "jurisdiction_id" : "id";
      const data = JSON.parse(String(f.get("data")));
      if (
        t === "sources" &&
        ("published_on" in data || "publication_date_precision" in data)
      ) {
        const parsed = publicationInput(
          data.published_on ?? "",
          data.publication_date_precision ?? "",
        );
        if (!parsed) throw Error();
        data.published_on = parsed.stored;
        data.publication_date_precision = parsed.precision;
      }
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
      return desk<string>("save", {
        ...payload,
        data: Object.fromEntries(keys.map((k, i) => [k, vals[i]])),
      });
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
    return await access(async (desk) => {
      const workbook = await read(f.get("file") as File);
      const overlay = f.get("classifier");
      const file =
        overlay instanceof File && overlay.size
          ? await mergeClassifier(workbook, overlay)
          : workbook;
      if (!f.has("map")) return { headers: file.headers };
      const result = await inspect(
        desk,
        file,
        JSON.parse(String(f.get("map"))),
        JSON.parse(String(f.get("aliases"))),
        String(f.get("proof") || ""),
        f.get("mode") === "enrich" ? "enrich" : "draft",
      );
      if (result.count) {
        updateTag("public-policies");
        revalidatePath("/admin");
      }
      return { headers: file.headers, ...result };
    });
  } catch {
    return {
      error:
        "File, mapping or access invalid. Check limits and remove formulas.",
    };
  }
}

type ReleasePreview = {
  live: boolean;
  proof?: string;
  selected: number;
  excluded: number;
  missingDates: number;
  blocked: string[];
  breakdown: Record<string, Record<string, Record<string, number>>>;
  references: Record<string, string[]>;
};
export async function release(
  _: { preview?: ReleasePreview; message?: string },
  form: FormData,
): Promise<{ preview?: ReleasePreview; message?: string }> {
  try {
    return await access(async (desk, admin) => {
      if (!admin) throw Error();
      const op = form.get("op");
      if (op === "preview")
        return { preview: await desk<ReleasePreview>("release:preview") };
      const proof = String(form.get("proof"));
      if (
        (op !== "publish" && op !== "withdraw") ||
        !/^[0-9a-f]{64}$/.test(proof)
      )
        throw Error();
      const result = await desk<{ changed?: number; unchanged?: boolean }>(
        "release:" + op,
        { proof, confirm: op },
      );
      if (!result.unchanged && result.changed !== 293) throw Error();
      updateTag("public-policies");
      revalidatePath("/admin");
      return {
        message: result.unchanged
          ? "Already processed. No changes."
          : op === "publish"
            ? "Published 293 Verified documents."
            : "Returned 293 documents and their newly published references to draft.",
      };
    });
  } catch {
    return {
      message:
        "Unable to confirm release state. Check access and run a fresh preview before retrying.",
    };
  }
}
