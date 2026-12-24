import "server-only";
import { unstable_cache } from "next/cache";
import { publicSettings } from "./env";
import { displayName, visiblePlace } from "./places";
import { publicDatabase } from "./supabase/public";

const projection =
  "id,slug,title,short_title,jurisdiction_code,jurisdiction_name,status,instrument_type,lead_authority,topics,announced_on,effective_on,last_development_on,next_milestone,next_milestone_on,summary,key_provisions,summary_ai,ai_summary_source,key_points,attribution_caveat,application_date,consultation_closes_on,nature,source_tier,primary_topic,scope_tags,instrument_subtype,reference_currency,regulated_activity,issuer_incorporation_req,regime_scope,co_authorities_text,superseded_reason,supersedes_text,citation_title,citation_url,publication_period,publication_date_precision,public_developments";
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
type CatalogRow = Awaited<ReturnType<typeof batch>>[number];
type Enriched =
  | "id"
  | "scope_tags"
  | "instrument_subtype"
  | "reference_currency"
  | "regulated_activity"
  | "issuer_incorporation_req"
  | "regime_scope"
  | "co_authorities_text"
  | "summary"
  | "key_provisions"
  | "summary_ai"
  | "ai_summary_source"
  | "key_points"
  | "attribution_caveat"
  | "application_date"
  | "consultation_closes_on"
  | "nature"
  | "source_tier"
  | "primary_topic"
  | "superseded_reason"
  | "supersedes_text"
  | "citation_title"
  | "citation_url"
  | "publication_period"
  | "publication_date_precision"
  | "public_developments";
export type Policy = Omit<CatalogRow, Enriched> &
  Partial<Pick<CatalogRow, Enriched>>;

// Cache bounded, anonymous view reads only. Never put arbitrary search terms in the cache.
export async function catalog() {
  try {
    const read = unstable_cache(
      batch,
      ["policy-directory", projection, publicSettings().url],
      { revalidate: 60, tags: ["public-policies"] },
    );
    const result: Policy[] = [];
    let cursor = "";
    for (;;) {
      const rows = await read(cursor);
      result.push(
        ...rows
          .filter((row) => visiblePlace(row.jurisdiction_code))
          .map((row) => ({
            ...row,
            jurisdiction_name: displayName(
              row.jurisdiction_code!,
              row.jurisdiction_name!,
            ),
          })),
      );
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

// RLS also returns published jurisdictions with no published documents.
async function readJurisdictions() {
  const all: { code: string; name: string }[] = [];
  let offset = 0;
  for (;;) {
    const { data, error } = await publicDatabase()
      .from("jurisdictions")
      .select("code,name")
      .order("code")
      .range(offset, offset + 199);
    if (error || !data) throw Error("Jurisdictions unavailable");
    all.push(
      ...data.filter((row) => visiblePlace(row.code) && row.code !== "EA"),
    );
    if (data.length < 200) return all;
    offset += data.length;
  }
}
export async function jurisdictions() {
  try {
    return await unstable_cache(
      readJurisdictions,
      ["public-jurisdictions", publicSettings().url],
      { tags: ["public-policies"], revalidate: 60 },
    )();
  } catch {
    return null;
  }
}
