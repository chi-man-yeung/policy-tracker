import "server-only";
import { unstable_cache } from "next/cache";
import { publicDatabase } from "./supabase/public";
import { publicSettings } from "./env";

type Detail = {
  summary: string | null;
  key_provisions: string | null;
  developments: {
    occurred_on: string;
    title: string;
    summary: string | null;
  }[];
  sources: {
    title: string | null;
    url: string;
    published_on: string | null;
    publication_period?: string | null;
    publication_date_precision?: string;
  }[];
};

async function readDetail(slug: string) {
  const { data, error } = await publicDatabase().rpc("policy_detail", {
    policy_slug: slug,
  });
  if (error) throw Error("Policy details unavailable");
  if (data === null) return null;
  const item = data as Detail;
  if (!Array.isArray(item.developments) || !Array.isArray(item.sources))
    throw Error("Invalid detail response");
  return item;
}
// Call only with slugs resolved through the published catalog. Do not cache errors.
export async function detail(slug: string) {
  try {
    return await unstable_cache(
      readDetail,
      ["policy-detail", publicSettings().url],
      { revalidate: 60, tags: ["public-policies"] },
    )(slug);
  } catch {
    return undefined;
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
