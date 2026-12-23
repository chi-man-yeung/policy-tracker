export const fields = {
  policies:
    "slug title short_title jurisdiction_id lead_authority_id instrument_type status summary key_provisions announced_on consultation_closes_on adopted_on effective_on next_milestone next_milestone_on official_url superseded_by_id",
  developments:
    "policy_id jurisdiction_id authority_id type title summary why_it_matters occurred_on significance new_status",
  sources:
    "policy_id development_id jurisdiction_id url title publisher document_type language published_on publication_date_precision accessed_on archive_url is_primary",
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
  "jurisdiction central_bank authority_if_different title_original title_english document_type topics publication_date effective_date status summary_2_to_3_sentences key_requirements_or_findings source_url document_url language relevance verification_notes accessed_date record_action known_id_or_source_id tracker_record_type parent_or_related_document supersedes_or_superseded_by confidence review_status publication_date_precision".split(
    " ",
  );
export const classifierColumns =
  "scope_tags topics primary_topic nature instrument_subtype source_tier attribution_caveat status superseded_reason is_deregulatory_or_withdrawal reference_currency regulated_activity issuer_incorporation_req summary_ai ai_summary_source key_points consultation_closing_date effective_date application_date confidence needs_review review_reason suggested_status suggested_effective_date classified_layer classified_model classified_at fetch_status text_truncated input_tokens cached_input_tokens output_tokens estimated_cost_usd".split(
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

export function publicationInput(value: string, precision = "") {
  const inferred = !value
    ? "unknown"
    : date(value)
      ? "day"
      : /^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(value)
        ? "month"
        : /^(?!0000)\d{4}$/.test(value)
          ? "year"
          : null;
  if (!inferred || (precision && precision !== inferred)) return null;
  return {
    precision: inferred,
    stored:
      inferred === "month"
        ? value + "-01"
        : inferred === "year"
          ? value + "-01-01"
          : value || null,
  };
}
