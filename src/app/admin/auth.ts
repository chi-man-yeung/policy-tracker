import "server-only";
import { cookies } from "next/headers";
import { publicSettings } from "@/lib/env";
import { Pool, type PoolClient } from "pg";
import { env } from "node:process";
const pool = new Pool({
  connectionString: env.EDITOR_DATABASE_URL,
  max: 4,
  connectionTimeoutMillis: 5000,
});
export async function auth(path: string, body?: object, token?: string) {
  const { url, key } = publicSettings();
  const res = await fetch(url + "/auth/v1/" + path, {
    method: body ? "POST" : "GET",
    headers: {
      apikey: key,
      Authorization: "Bearer " + (token || key),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
    redirect: "error",
  });
  if (!res.ok) throw Error("Authentication failed");
  return res.json();
}
export async function identity() {
  const token = (await cookies()).get("editor")?.value;
  if (!token || !env.EDITOR_DATABASE_URL) return;
  const user = await auth("user", undefined, token);
  const claims = JSON.parse(
    Buffer.from(token.split(".")[1], "base64url").toString(),
  );
  if (
    !user.id ||
    user.id !== claims.sub ||
    claims.exp <= Date.now() / 1000 ||
    claims.is_anonymous
  )
    return;
  const factors =
    user.factors?.filter(
      (f: { factor_type: string; status: string }) =>
        f.factor_type === "totp" && f.status === "verified",
    ) ?? [];
  return {
    token,
    id: String(user.id),
    factor: factors[0]?.id,
    verified:
      !!factors.length &&
      claims.aal === "aal2" &&
      claims.amr?.some((x: { method: string }) => x.method === "totp"),
  };
}
export async function access<T>(
  fn: (db: PoolClient, admin: boolean, id: string) => Promise<T>,
  mfa = true,
) {
  const u = await identity();
  if (!u || (mfa && !u.verified)) throw Error("Denied");
  const db = await pool.connect();
  try {
    await db.query("begin");
    await db.query("select set_config('request.jwt.claim.sub',$1,true)", [
      u.id,
    ]);
    const role = (
      await db.query(
        "select role from public.user_roles where user_id=$1 for share",
        [u.id],
      )
    ).rows[0]?.role;
    if (!["editor", "admin"].includes(role)) throw Error("Denied");
    const out = await fn(db, role === "admin", u.id);
    await db.query("commit");
    return out;
  } catch (e) {
    await db.query("rollback");
    throw e;
  } finally {
    db.release();
  }
}
