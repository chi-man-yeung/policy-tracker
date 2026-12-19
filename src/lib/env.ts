import "server-only";
import { env as runtime } from "node:process";
export function publicSettings() {
  // Read server settings at request time so isolated test servers can override them.
  const url = new URL(runtime.NEXT_PUBLIC_SUPABASE_URL ?? "");
  const key = runtime.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (
    (url.protocol !== "https:" &&
      !(
        url.protocol === "http:" &&
        ["localhost", "127.0.0.1"].includes(url.hostname)
      )) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  )
    throw new Error("Invalid Supabase URL");
  if (
    !key ||
    (!key.startsWith("sb_publishable_") &&
      JSON.parse(Buffer.from(key.split(".")[1] ?? "", "base64url").toString())
        .role !== "anon")
  )
    throw new Error("Expected a Supabase publishable or anonymous key");
  return { url: url.origin, key };
}
