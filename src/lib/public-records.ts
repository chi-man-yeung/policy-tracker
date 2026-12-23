import "server-only";
import { publicationValue } from "./format";
import { indexDocument } from "./document-index";
import { catalog, type Policy } from "./catalog";
import { citation, detail } from "./policy-detail";

export type PublicDetail = NonNullable<Awaited<ReturnType<typeof detail>>>;
export type DocumentRecord = Policy & {
  published: string | null;
  data: PublicDetail | undefined;
};

// Dates belong to primary citations. An announcement or effective date
// must never silently become a missing publication date.
export function publicationDate(data?: PublicDetail) {
  return (
    data?.sources
      .filter((s) => citation(s.url))
      .map(publicationValue)
      .filter((s): s is string => s !== null)
      .sort()[0] ?? null
  );
}

// The anonymous overview includes the citation and timeline fields used by lists.
export async function documents(
  include: (row: Policy) => boolean = () => true,
) {
  const rows = await catalog();
  if (!rows) return null;
  const records: DocumentRecord[] = rows.filter(include).map((row) => ({
    ...row,
    published: row.publication_period ?? null,
    data: {
      summary: row.summary_ai ?? row.summary ?? null,
      key_provisions: row.key_provisions ?? null,
      developments: (row.public_developments ??
        []) as PublicDetail["developments"],
      sources: row.citation_url
        ? [
            {
              title: row.citation_title ?? null,
              url: row.citation_url,
              published_on: row.publication_period ?? null,
            },
          ]
        : [],
    },
  }));
  records.sort(
    (a, b) =>
      (b.published ?? "").localeCompare(a.published ?? "") ||
      a.title!.localeCompare(b.title!, "en"),
  );
  return { records, incomplete: false };
}

export function libraryRow(row: DocumentRecord) {
  const sources = row.data?.sources.filter((s) => citation(s.url)) ?? [];
  return {
    ...indexDocument({ ...row, data: row.data && { ...row.data, sources } }),
    original:
      sources.find((s) => /\.pdf\b/i.test(s.url))?.url ?? sources[0]?.url,
  };
}
