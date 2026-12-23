import contract from "./policy-contract.json" with { type: "json" };

export const statusMapping = {
  adopted_pending: "adopted",
  closed_awaiting_final: "consultation_closed",
  informational: "research_only",
};

export function splitCell(value, separator = ";") {
  return String(value ?? "")
    .split(separator)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function validateMasterRow(row) {
  const errors = [];
  const warnings = [];
  const { enums, bounds } = contract;
  for (const field of [
    "nature",
    "source_tier",
    "status",
    "reference_currency",
    "issuer_incorporation_req",
    "ai_summary_source",
    "superseded_reason",
  ]) {
    if (row[field] && !enums[field].includes(row[field])) errors.push(field);
  }
  for (const field of [
    "scope_tags",
    "topics",
    "regulated_activity",
    "key_points",
  ]) {
    const items = splitCell(row[field], field === "key_points" ? " | " : ";");
    if (
      items.length < (bounds[field + "_min"] ?? 0) ||
      items.length > bounds[field + "_max"] ||
      (enums[field] && items.some((item) => !enums[field].includes(item)))
    )
      errors.push(field);
    if (field === "topics" && !items.includes(row.primary_topic))
      errors.push("primary_topic");
  }
  if (
    !row.doc_id ||
    !(row.title_english || row.title_original) ||
    !row.jurisdiction ||
    !row.source_url
  )
    errors.push("required");
  const nonUaeAed =
    /^aed_/.test(row.reference_currency) &&
    !/^(?:AE-|AE\b|United Arab Emirates|UAE\b|ADGM\b|DIFC\b|Dubai\b)/i.test(
      row.jurisdiction,
    );
  if (nonUaeAed) errors.push("reference_currency outside UAE");
  for (const field of [
    "effective_date",
    "application_date",
    "consultation_closing_date",
  ]) {
    const value = row[field];
    if (
      value &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(value) ||
        !Number.isFinite(Date.parse(value)) ||
        new Date(value).toISOString().slice(0, 10) !== value)
    )
      errors.push(field);
  }
  if (
    row.source_tier === "market_intelligence" &&
    (row.nature !== "market_report" ||
      row.application_date ||
      row.effective_date ||
      row.consultation_closing_date)
  )
    errors.push("market_intelligence");
  const missingPublicationPeriod =
    !row.publication_date &&
    ["month", "year"].includes(row.publication_date_precision);
  if (missingPublicationPeriod)
    warnings.push(
      "Publication date is blank. The supplied precision is retained only in provenance.",
    );
  if (
    row.application_date &&
    /^\d{4}-\d\d-\d\d$/.test(row.publication_date) &&
    row.application_date < row.publication_date
  )
    warnings.push("application precedes publication");
  return { errors, warnings, nonUaeAed, missingPublicationPeriod };
}
