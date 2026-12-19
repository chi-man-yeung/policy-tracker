export const fields = {
  policies:
    "slug title short_title jurisdiction_id lead_authority_id instrument_type status summary key_provisions announced_on consultation_closes_on adopted_on effective_on next_milestone next_milestone_on official_url superseded_by_id",
  developments:
    "policy_id jurisdiction_id authority_id type title summary why_it_matters occurred_on significance new_status",
  sources:
    "policy_id development_id jurisdiction_id url title publisher document_type language published_on accessed_on archive_url is_primary",
  jurisdictions:
    "code name kind region subregion parent_id lng lat show_marker",
  jurisdiction_profiles:
    "jurisdiction_id stance headline overview approach lead_policy_id last_reviewed_on",
  topics: "slug name parent_id description tier sort_order",
  authorities: "jurisdiction_id name short_name kind website",
};
export type Table = keyof typeof fields;
export const tables = Object.keys(fields) as Table[];
export const columns =
  "jurisdiction central_bank authority_if_different title_original title_english document_type topics publication_date effective_date status summary_2_to_3_sentences key_requirements_or_findings source_url document_url language relevance verification_notes accessed_date record_action known_id_or_source_id tracker_record_type parent_or_related_document supersedes_or_superseded_by confidence review_status".split(
    " ",
  );
export function urlKey(s: string) {
  try {
    const u = new URL(s);
    if (!/^https?:\/\//i.test(s) || u.username || u.password || /\s/.test(s))
      return "";
    for (const k of [...u.searchParams.keys()])
      if (/^(utm_|fbclid$|gclid$)/i.test(k)) u.searchParams.delete(k);
    u.searchParams.sort();
    return u.host + u.pathname.replace(/\/+$/, "") + u.search;
  } catch {
    return "";
  }
}
export function date(s: string) {
  return (
    /^\d{4}-\d\d-\d\d$/.test(s) &&
    !s.startsWith("0000") &&
    Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().startsWith(s)
  );
}
