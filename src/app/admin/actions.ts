"use server";
import { cookies } from "next/headers";
import { updateTag, revalidatePath } from "next/cache";
import { env } from "node:process";
import { auth, access, identity, DeskHttpError, type Desk } from "./auth";
import { inspect, read, mergeClassifier, ColumnMappingError } from "./importer";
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
const importErrors = {
  access: "Import access was denied. Sign in and verify your authenticator.",
  workbook: "Unable to read the research file. Check the file limits and remove formulas.",
  classifier: "Unable to read the classification JSON. Check that it matches the research file by doc_id.",
  mapping: "Invalid column mapping. Check the selected columns.",
  aliases: "Invalid value mapping JSON. Enter an object with text values.",
  catalog: "Unable to load or use the import catalog. Try again.",
  enrich: "Unable to check existing policies. Run a fresh preview and try again.",
  import: "Unable to confirm the draft import. Run a fresh preview and try again.",
};

function importMapping(value: FormDataEntryValue | null): Record<string, string> {
  const parsed: unknown = JSON.parse(String(value ?? "{}"));
  if (
    !parsed ||
    typeof parsed !== "object" ||
    Array.isArray(parsed) ||
    Object.values(parsed).some((entry) => typeof entry !== "string")
  )
    throw Error("Invalid mapping");
  return parsed as Record<string, string>;
}

export async function upload(f: FormData): Promise<{
  headers: string[];
  error?: string;
  proof?: string;
  count?: number;
  outcomes?: {
    line: number;
    title: string;
    status?: string;
    jurisdiction: string | null;
    errors: string[];
    warnings: string[];
    details: Record<string, string>;
  }[];
}> {
  let headers: string[] = [];
  let stage: keyof typeof importErrors = "access";
  try {
    return await access(async (desk) => {
      stage = "workbook";
      const workbook = await read(f.get("file") as File);
      headers = workbook.headers;
      stage = "classifier";
      const file = await mergeClassifier(workbook, f.get("classifier"));
      headers = file.headers;
      if (!f.has("map")) return { headers };
      stage = "mapping";
      const map = importMapping(f.get("map"));
      stage = "aliases";
      const aliases = importMapping(f.get("aliases"));
      const request: Desk = (op, payload) => {
        if (op === "catalog" || op === "enrich" || op === "import") stage = op;
        return desk(op, payload);
      };
      const mode = f.get("mode") === "enrich" ? "enrich" : "draft";
      stage = "mapping";
      const result = await inspect(
        request,
        file,
        map,
        aliases,
        String(f.get("proof") || ""),
        mode,
      );
      if (result.count) {
        updateTag("public-policies");
        revalidatePath("/admin");
      }
      const outcomes = result.outcomes.map(
        ({ line, title, status, errors, warnings, raw, r, jurisdiction }) => ({
          line,
          title,
          status,
          jurisdiction,
          errors,
          warnings,
          details:
            mode === "enrich"
              ? Object.fromEntries(
                  ["doc_id", "scope_tags", "nature", "summary_ai", "key_points"]
                    .filter((field) => raw[field])
                    .map((field) => [field, raw[field]]),
                )
              : {
                  document_type: r.document_type,
                  source_url: r.source_url,
                  publication_date: r.publication_date,
                  publication_date_precision: r.publication_date_precision,
                },
        }),
      );
      return { headers, proof: result.proof, count: result.count, outcomes };
    });
  } catch (cause) {
    const http = cause instanceof DeskHttpError ? cause : undefined;
    console.error("Import failed", { stage, status: http?.status ?? null });
    return {
      headers,
      error: http?.timedOut
        ? "The database request timed out. Run a fresh preview and try again."
        : cause instanceof ColumnMappingError
          ? cause.message
          : importErrors[stage],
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
