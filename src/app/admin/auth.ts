import "server-only";
import { cookies } from "next/headers";
import { publicSettings } from "@/lib/env";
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
  if (!res.ok) throw new DeskHttpError(res.status);
  return res.json();
}
export async function identity() {
  const token = (await cookies()).get("editor")?.value;
  if (!token) return;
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

// No SQL credentials, actor overrides or caller-supplied claims cross this boundary.
export type Desk = <T>(op: string, payload?: object) => Promise<T>;
export class DeskHttpError extends Error {
  constructor(
    readonly status: number,
    readonly timedOut = false,
  ) {
    super("Editorial request failed");
  }
}

export async function access<T>(
  fn: (desk: Desk, admin: boolean) => Promise<T>,
  mfa = true,
) {
  const u = await identity();
  if (!u || (mfa && !u.verified)) throw Error("Denied");
  const { url, key } = publicSettings();
  const desk: Desk = async (op, payload = {}) => {
    const release = op.startsWith("release:");
    const framework = op.startsWith("framework:");
    const endpoint = framework
      ? "framework_review"
      : release
        ? "verified_release"
        : "editor_desk";
    const response = await fetch(url + "/rest/v1/rpc/" + endpoint, {
      method: "POST",
      redirect: "error",
      cache: "no-store",
      headers: {
        apikey: key,
        Authorization: "Bearer " + u.token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        op: framework ? op.slice(10) : release ? op.slice(8) : op,
        payload,
      }),
    });
    if (!response.ok) {
      const body = await response.json().catch(() => null);
      throw new DeskHttpError(
        response.status,
        body?.code === "57014" || response.status === 504,
      );
    }
    return response.json();
  };
  if (!mfa) {
    if (!(await desk<boolean>("member"))) throw Error("Denied");
    return fn(desk, false);
  }
  const { admin } = await desk<{ admin: boolean }>("access");
  return fn(desk, admin);
}
