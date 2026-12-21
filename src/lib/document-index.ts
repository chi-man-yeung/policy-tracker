import type { DocumentRecord } from "./public-records";

export type PolicyEvent = {
  series: "policy";
  date: string;
  kind: "Publication" | "Announcement" | "Development" | "Effective date";
  title: string;
  slug: string;
  jurisdiction: string;
  code: string;
};

export function policyEvents(records: DocumentRecord[]) {
  const events: PolicyEvent[] = [];
  for (const p of records) {
    function add(
      date: string | null,
      kind: PolicyEvent["kind"],
      title = p.title!,
    ) {
      if (date)
        events.push({
          series: "policy",
          date,
          kind,
          title,
          slug: p.slug!,
          jurisdiction: p.jurisdiction_name!,
          code: p.jurisdiction_code!,
        });
    }
    add(p.published, "Publication");
    if (p.announced_on !== p.published) add(p.announced_on, "Announcement");
    add(p.effective_on, "Effective date");
    for (const event of p.data?.developments ?? [])
      add(event.occurred_on, "Development", event.title);
  }
  return events.sort(
    (a, b) =>
      b.date.localeCompare(a.date) || a.title.localeCompare(b.title, "en"),
  );
}

export const regimes = ["AE", "AE-ADGM", "AE-DIFC", "AE-DUB"];
export function jurisdictionGroup(code: string) {
  return regimes.includes(code) ? "AE" : code;
}

export const filterKeys = [
  "jurisdiction",
  "topic",
  "status",
  "year",
  "authority",
] as const;
export type Filters = Partial<
  Record<(typeof filterKeys)[number] | "q", string>
>;

function normalized(value: string) {
  return value.normalize("NFKC").toLowerCase().replace(/[_-]+/g, " ");
}

// One search result per published document, even if it has multiple citations.
export function indexDocument(p: DocumentRecord) {
  const {
    data,
    published,
    title,
    slug,
    jurisdiction_name,
    jurisdiction_code,
    lead_authority,
    status,
    topics,
    instrument_type,
  } = p;
  return {
    title: title!,
    slug: slug!,
    jurisdiction: jurisdiction_code!,
    place: jurisdiction_name!,
    authority: lead_authority,
    status,
    topics: topics ?? [],
    published,
    year: published?.slice(0, 4),
    type: instrument_type,
    text: normalized(
      [
        title,
        p.short_title,
        jurisdiction_name,
        jurisdiction_code,
        regimes.includes(jurisdiction_code!) ? "United Arab Emirates UAE" : "",
        lead_authority,
        status,
        instrument_type,
        ...(topics ?? []),
        data?.summary,
        data?.key_provisions,
        ...(data?.developments.map((d) => d.title + " " + (d.summary ?? "")) ??
          []),
        ...(data?.sources.map((s) => s.title) ?? []),
      ].join(" "),
    ),
  };
}
export type IndexedDocument = ReturnType<typeof indexDocument>;

export function matchesDocument(row: IndexedDocument, filters: Filters) {
  if (
    !filterKeys.every(
      (key) =>
        !filters[key] ||
        (key === "topic"
          ? row.topics.includes(filters[key])
          : row[key] === filters[key]),
    )
  )
    return false;
  return normalized(filters.q ?? "")
    .trim()
    .split(/\s+/)
    .every((token) => row.text.includes(token));
}
