import { displayCode, displayName, regimes } from "./places";
export { jurisdictionGroup, regimes } from "./places";
import { exactDay, partialPeriod } from "./format";
import { documentFacets, facetValues, matchesFacet } from "./document-facets";
import type { Policy } from "./catalog";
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
      if (exactDay(date) || (kind === "Publication" && partialPeriod(date)))
        events.push({
          series: "policy",
          date,
          kind,
          title,
          slug: p.slug!,
          jurisdiction:
            p.jurisdiction_code === "EA"
              ? "European Union"
              : p.jurisdiction_name!,
          code: displayCode(p.jurisdiction_code!),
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

export const filterKeys = [
  "jurisdiction",
  "topic",
  "status",
  "year",
  "authority",
  ...documentFacets,
] as const;
export type Filters = Partial<
  Record<
    (typeof filterKeys)[number] | "q" | "history" | "exact" | "market",
    string
  >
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
    ...facetValues(p),
    jurisdictionCode: jurisdiction_code,
    jurisdiction: displayCode(jurisdiction_code!),
    place: displayName(jurisdiction_code!, jurisdiction_name!),
    authority: lead_authority,
    status,
    topics: topics ?? [],
    published,
    effective: p.effective_on,
    closes: p.consultation_closes_on,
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
        ...(data?.sources.map((s) => [s.title, s.url].join(" ")) ?? []),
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
        matchesFacet(
          key === "topic"
            ? row.topics
            : key === "jurisdiction" && filters.exact === "1"
              ? row.jurisdictionCode
              : row[key],
          filters[key],
        ),
    )
  )
    return false;
  return normalized(filters.q ?? "")
    .trim()
    .split(/\s+/)
    .every((token) => row.text.includes(token));
}

export const attentionGroups = {
  effective: "Coming into effect",
  consultation: "Consultations open",
  recent: "Recently published",
};
export type Attention = keyof typeof attentionGroups;
export function attentionRows(
  rows: DocumentRecord[],
  group: Attention,
  today: string,
) {
  if (group === "effective") return comingIntoEffect(rows, today);
  return rows
    .filter(currentDocument)
    .filter((r) =>
      group === "consultation"
        ? r.status === "in_consultation" &&
          (!r.consultation_closes_on || r.consultation_closes_on >= today)
        : (exactDay(r.published) || partialPeriod(r.published)) &&
          r.published <= today,
    )
    .sort(
      (a, b) =>
        (group === "consultation"
          ? (a.consultation_closes_on ?? "9999").localeCompare(
              b.consultation_closes_on ?? "9999",
            )
          : 0) ||
        (b.published ?? "").localeCompare(a.published ?? "") ||
        a.title!.localeCompare(b.title!, "en"),
    );
}
export function comingIntoEffect(rows: DocumentRecord[], today: string) {
  return rows
    .filter(
      (r) =>
        currentDocument(r) &&
        exactDay(r.effective_on) &&
        r.effective_on > today,
    )
    .sort(
      (a, b) =>
        a.effective_on!.localeCompare(b.effective_on!) ||
        a.title!.localeCompare(b.title!, "en"),
    );
}
export function currentDocument(row: {
  status: string | null;
  source_tier?: string | null;
}) {
  return (
    row.status !== "superseded" && row.source_tier !== "market_intelligence"
  );
}

export function summarize(records: DocumentRecord[], today: string) {
  const rows = records.filter(currentDocument);
  const statuses = new Map<string, number>();
  for (const r of rows) {
    const status = r.status ?? "not_stated";
    statuses.set(status, (statuses.get(status) ?? 0) + 1);
  }
  return {
    count: rows.length,
    statuses: [...statuses].sort(([a], [b]) => a.localeCompare(b, "en")),
    latest: attentionRows(rows, "recent", today)[0]?.published ?? null,
    next: comingIntoEffect(rows, today)[0]?.effective_on ?? null,
    authorities: [
      ...new Set(
        rows.flatMap((r) => (r.lead_authority ? [r.lead_authority] : [])),
      ),
    ].sort(),
  };
}
// Shared scope indicates editorial relevance, not a legal relationship.
export function relatedDocuments(row: Policy, all: Policy[]) {
  return all
    .filter(
      (other) =>
        other.slug !== row.slug &&
        other.jurisdiction_code === row.jurisdiction_code &&
        other.topics?.some((topic) => row.topics?.includes(topic)),
    )
    .sort(
      (a, b) =>
        Number(b.lead_authority === row.lead_authority) -
          Number(a.lead_authority === row.lead_authority) ||
        a.title!.localeCompare(b.title!, "en"),
    )
    .slice(0, 3);
}
