import "server-only";
import { unstable_cache } from "next/cache";
import { publicDatabase } from "./supabase/public";
import { publicSettings } from "./env";

async function batch(offset: number) {
  const { data, error } = await publicDatabase()
    .from("jurisdiction_map")
    .select(
      "code,name,region,subregion,headline,stance,last_reviewed_on,policy_count,policy_slug,policy_title,map_ids,lng,lat,show_marker",
    )
    .order("code")
    .range(offset, offset + 199);
  if (error || !data) throw Error("Profiles unavailable");
  return data;
}
export type Profile = Awaited<ReturnType<typeof batch>>[number];
export async function profiles() {
  try {
    const read = unstable_cache(
      batch,
      ["published-profiles", publicSettings().url],
      { tags: ["public-policies"], revalidate: 60 },
    );
    const all: Profile[] = [];
    for (;;) {
      const rows = await read(all.length);
      all.push(...rows);
      if (rows.length < 200) break;
    }
    return all
      .filter((p) => p.code && p.name)
      .sort((a, b) => a.name!.localeCompare(b.name!, "en"));
  } catch {
    return null;
  }
}
export function profileLink(p: Profile) {
  return "/jurisdictions/" + encodeURIComponent(p.code!);
}
export function countLabel(n: number | null) {
  return n === 1 ? "1 policy" : (n ?? 0) + " policies";
}
