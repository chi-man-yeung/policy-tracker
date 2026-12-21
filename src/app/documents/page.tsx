import { siteMetadata } from "@/lib/site";
import Link from "next/link";
import {
  catalog,
  dateLabel,
  param,
  type Policy,
  type Params,
} from "@/lib/catalog";
import { citation, detail } from "@/lib/policy-detail";
import "../policies/policies.css";
export const dynamic = "force-dynamic";
export const metadata = siteMetadata("Documentation library");

type DocumentEntry = {
  title: string;
  href: string;
  date: string | null;
  parents: Policy[];
};
async function library(rows: Policy[]) {
  const docs = new Map<string, DocumentEntry>();
  let incomplete = false;
  // Bound concurrent RPCs. Reuse tagged reads from policy pages.
  for (let i = 0; i < rows.length; i += 6) {
    const slice = rows.slice(i, i + 6);
    const results = await Promise.all(slice.map((p) => detail(p.slug!)));
    results.forEach((data, index) => {
      if (!data) {
        incomplete = true;
        return;
      }
      const policy = slice[index];
      for (const s of data.sources) {
        const href = citation(s.url);
        if (!href) continue;
        const item = docs.get(href) ?? {
          title: s.title || new URL(href).hostname,
          href,
          date: s.published_on,
          parents: [] as Policy[],
        };
        if (!item.parents.includes(policy)) item.parents.push(policy);
        docs.set(href, item);
      }
    });
  }
  return {
    incomplete,
    items: [...docs.values()].sort(
      (a, b) =>
        (b.date ?? "").localeCompare(a.date ?? "") ||
        a.title.localeCompare(b.title, "en"),
    ),
  };
}
export default async function Documents({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const rows = await catalog();
  const params = await searchParams;
  const q = param(params.q),
    code = param(params.jurisdiction);
  const choices = new Map(
    rows?.map((p) => [p.jurisdiction_code, p.jurisdiction_name]),
  );
  const { items, incomplete } = await library(
    (rows ?? []).filter((p) => !code || p.jurisdiction_code === code),
  );
  const matches = items.filter((item) =>
    [
      item.title,
      new URL(item.href).hostname,
      ...item.parents.map((p) => p.title),
    ]
      .join(" ")
      .toLowerCase()
      .includes(q.toLowerCase()),
  );
  return (
    <main className="wrap directory" id="content">
      <nav aria-label="Publication">
        <Link href="/">Home</Link> / <Link href="/policies">Policy index</Link>{" "}
        / <Link href="/jurisdictions">Jurisdictions</Link>
      </nav>
      <h1>Documentation library</h1>
      <p>
        Primary sources for published policies and developments, newest first.
        Document links open the original source.
      </p>
      {!rows ? (
        <p role="alert">Documents are temporarily unavailable.</p>
      ) : (
        <>
          <form
            role="search"
            action="/documents"
            key={JSON.stringify([q, code])}
          >
            <label className="search-field">
              Search documents
              <input
                name="q"
                type="search"
                maxLength={120}
                placeholder="Document, website or policy…"
                defaultValue={q}
              />
            </label>
            <label>
              Jurisdiction
              <select name="jurisdiction" defaultValue={code}>
                <option value="">All jurisdictions</option>
                {[...choices]
                  .sort((a, b) => a[1]!.localeCompare(b[1]!, "en"))
                  .map(([key, name]) => (
                    <option key={key} value={key!}>
                      {name}
                    </option>
                  ))}
              </select>
            </label>
            <button>Apply filters</button>
          </form>
          {incomplete && (
            <p role="alert">
              Some source lists are temporarily unavailable. Results may be
              incomplete.
            </p>
          )}
          <div className="result-line">
            <p role="status">
              {matches.length
                ? matches.length +
                  (matches.length === 1 ? " document" : " documents")
                : q || code
                  ? "No matching documents."
                  : "No public documents available."}
            </p>
            <Link href="/documents">Reset</Link>
          </div>
          <ul>
            {matches.map((item) => (
              <li key={item.href}>
                <div>
                  <p className="where">{new URL(item.href).hostname}</p>
                  <h2>
                    <a href={item.href} rel="noreferrer">
                      {item.title}{" "}
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 16 16"
                        width="0.7em"
                        height="0.7em"
                        className="inline-block align-baseline"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        fill="none"
                      >
                        <path d="M2 14 14 2M3 2h11v11" />
                      </svg>
                    </a>
                  </h2>
                  {item.parents.map((p) => (
                    <p key={p.slug}>
                      {p.jurisdiction_name} ·{" "}
                      <Link href={"/policies/" + encodeURIComponent(p.slug!)}>
                        {p.title}
                      </Link>
                    </p>
                  ))}
                </div>
                {item.date ? (
                  <time dateTime={item.date}>{dateLabel(item.date)}</time>
                ) : (
                  <span>Undated</span>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
