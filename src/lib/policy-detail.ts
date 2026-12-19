import "server-only";
import { publicSettings } from "./env";

type Detail = {
  summary: string | null;
  key_provisions: string | null;
  developments: {
    occurred_on: string;
    title: string;
    summary: string | null;
  }[];
  sources: { title: string | null; url: string; published_on: string | null }[];
};

// Until 0008 is reviewed, exercise the proposed contract only with the loopback fixture.
export async function detail(slug: string): Promise<Detail | null> {
  const { url, key } = publicSettings();
  if (url !== "http://127.0.0.1:4120" || key !== "sb_publishable_local_test")
    return null;
  try {
    const res = await fetch(url + "/rest/v1/rpc/policy_detail", {
      method: "POST",
      headers: { apikey: key, "Content-Type": "application/json" },
      body: JSON.stringify({ policy_slug: slug }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(5000),
    });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}
export function citation(value: string) {
  try {
    const url = new URL(value);
    if (
      ["https:", "http:"].includes(url.protocol) &&
      !url.username &&
      !url.password
    )
      return url.href;
  } catch {}
  return null;
}
