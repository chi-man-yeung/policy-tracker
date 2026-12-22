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

// Use only slugs returned by the anonymous overview. Retain the existing
// per-document cache and avoid a request burst against the detail RPC.
export async function documents(
  include: (row: Policy) => boolean = () => true,
) {
  const rows = await catalog();
  if (!rows) return null;
  const selected = rows.filter(include);
  const records: DocumentRecord[] = [];
  let incomplete = false;
  for (let i = 0; i < selected.length; i += 8) {
    const batch = selected.slice(i, i + 8);
    const results = await Promise.all(batch.map((p) => detail(p.slug!)));
    batch.forEach((p, index) => {
      const data = results[index];
      if (data === null) return; // Withdrawn since the overview read.
      if (!data) incomplete = true;
      records.push({ ...p, data, published: publicationDate(data) });
    });
  }
  records.sort(
    (a, b) =>
      (b.published ?? "").localeCompare(a.published ?? "") ||
      a.title!.localeCompare(b.title!, "en"),
  );
  return { records, incomplete };
}

export function libraryRow(row: DocumentRecord) {
  const sources = row.data?.sources.filter((s) => citation(s.url)) ?? [];
  return {
    ...indexDocument({ ...row, data: row.data && { ...row.data, sources } }),
    original:
      sources.find((s) => /\.pdf\b/i.test(s.url))?.url ?? sources[0]?.url,
  };
}
