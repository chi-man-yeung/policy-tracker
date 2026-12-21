import "server-only";
import { unstable_cache } from "next/cache";
import { publicSettings } from "./env";
import { publicDatabase } from "./supabase/public";

const projection =
  "slug,title,short_title,jurisdiction_code,jurisdiction_name,status,instrument_type,lead_authority,topics,announced_on,effective_on,last_development_on,next_milestone,next_milestone_on";
async function batch(after: string) {
  let query = publicDatabase()
    .from("policy_overview")
    .select(projection)
    .order("slug")
    .limit(200);
  if (after) query = query.gt("slug", after);
  const { data, error } = await query;
  if (error || !Array.isArray(data)) throw Error("Policy read failed");
  return data;
}
export type Policy = Awaited<ReturnType<typeof batch>>[number];

// Cache bounded, anonymous view reads only. Never put arbitrary search terms in the cache.
export async function catalog() {
  try {
    const read = unstable_cache(
      batch,
      ["policy-directory", publicSettings().url],
      { revalidate: 60, tags: ["public-policies"] },
    );
    const result: Policy[] = [];
    let cursor = "";
    for (;;) {
      const rows = await read(cursor);
      result.push(...rows);
      if (rows.length < 200) return result;
      const next = rows.at(-1)?.slug;
      if (!next || next === cursor) throw Error("Missing cursor");
      cursor = next;
    }
  } catch {
    return null;
  }
}
export { label, dateLabel } from "./format";
export type Params = Record<string, string | string[] | undefined>;
export function param(value: Params[string]) {
  return typeof value === "string" ? value.trim().slice(0, 120) : "";
}
