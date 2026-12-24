import { Crumbs } from "../brief";
import { siteMetadata } from "@/lib/site";
import Link from "next/link";
import { catalog, label, param, dateLabel, type Params } from "@/lib/catalog";
import {
  documentFacets,
  facetValues,
  matchesFacet,
} from "@/lib/document-facets";
import "./policies.css";
export const dynamic = "force-dynamic";
export const metadata = siteMetadata("Policy index");
const size = 10;
const sorted = (items: (string | null)[]) =>
  [...new Set(items.filter((x): x is string => !!x))].sort((a, b) =>
    a.localeCompare(b, "en"),
  );
export default async function Index({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const params = await searchParams;
  const rows = await catalog();
  const history = param(params.history) === "1";
  const facets = Object.fromEntries(
    documentFacets.map((key) => [key, param(params[key])]),
  );
  const all = (rows ?? []).filter(
    (r) =>
      (history || r.status !== "superseded") &&
      (facets.source_tier === "market_intelligence" ||
        r.source_tier !== "market_intelligence"),
  );
  const q = param(params.q),
    jurisdiction = param(params.jurisdiction),
    topic = param(params.topic),
    status = param(params.status);
  const sort = param(params.sort);
  const options = [
    {
      name: "jurisdiction",
      value: jurisdiction,
      choices: sorted(all.map((p) => p.jurisdiction_name)),
    },
    {
      name: "topic",
      value: topic,
      choices: sorted(all.flatMap((p) => p.topics ?? [])),
    },
    {
      name: "status",
      value: status,
      choices: sorted(all.map((p) => p.status)),
    },
    ...documentFacets.map((name) => ({
      name,
      value: facets[name],
      choices: sorted(
        (rows ?? []).flatMap((row) => facetValues(row)[name] ?? []),
      ),
    })),
  ];
  const terms = q.toLowerCase().split(/\s+/);
  const matches = all.filter((p) => {
    if (
      (jurisdiction && p.jurisdiction_name !== jurisdiction) ||
      (topic && !p.topics?.includes(topic)) ||
      (status && p.status !== status) ||
      !documentFacets.every(
        (key) => !facets[key] || matchesFacet(facetValues(p)[key], facets[key]),
      )
    )
      return false;
    const searchable = [
      p.title,
      p.short_title,
      p.jurisdiction_name,
      p.jurisdiction_code,
      p.lead_authority,
      label(p.instrument_type),
      ...(p.topics ?? []),
    ]
      .join(" ")
      .toLowerCase()
      .replaceAll("-", " ");
    return terms.every((term) =>
      searchable.includes(term.replaceAll("-", " ")),
    );
  });
  matches.sort((a, b) => {
    const primary =
      sort === "jurisdiction"
        ? (a.jurisdiction_name ?? "").localeCompare(
            b.jurisdiction_name ?? "",
            "en",
          )
        : sort === "latest"
          ? (b.last_development_on ?? "").localeCompare(
              a.last_development_on ?? "",
            )
          : 0;
    return (
      primary ||
      (a.title ?? "").localeCompare(b.title ?? "", "en") ||
      (a.slug ?? "").localeCompare(b.slug ?? "")
    );
  });
  const total = matches.length;
  const pages = Math.max(1, Math.ceil(total / size));
  const page = Math.min(
    pages,
    Math.max(1, Math.floor(Number(param(params.page)) || 1)),
  );
  const start = (page - 1) * size;
  const href = (n: number) => ({
    pathname: "/policies",
    query: {
      q,
      jurisdiction,
      topic,
      status,
      ...facets,
      sort,
      history: history ? "1" : undefined,
      page: n,
    },
  });
  return (
    <main id="content" className="wrap directory">
      <Crumbs links={[["/documents", "Documents"]]} current="Policy index" />
      <h1>Policy index</h1>
      <p>
        Browse published stablecoin and DeFi policies by jurisdiction, topic and
        status.
      </p>
      {rows === null ? (
        <p role="alert">
          Policies are temporarily unavailable. Please try again later.
        </p>
      ) : (
        <>
          <form action="/policies" role="search" key={JSON.stringify(params)}>
            <label className="search-field">
              Search policies
              <input
                type="search"
                name="q"
                maxLength={120}
                defaultValue={q}
                placeholder="Title, authority or keyword…"
                autoComplete="off"
              />
            </label>
            {options.map(({ name, value, choices }) => (
              <label key={name}>
                {label(name)}
                <select name={name} defaultValue={value}>
                  <option value="">All</option>
                  {value && !choices.includes(value) && (
                    <option value={value}>{value} (unavailable)</option>
                  )}
                  {choices.map((x) => (
                    <option key={x} value={x}>
                      {name === "jurisdiction" ? x : label(x)}
                    </option>
                  ))}
                </select>
              </label>
            ))}
            <label>
              Sort by
              <select name="sort" defaultValue={sort}>
                <option value="">Title (A–Z)</option>
                <option value="jurisdiction">Jurisdiction</option>
                <option value="latest">Latest development</option>
              </select>
            </label>
            <label>
              <input
                type="checkbox"
                name="history"
                value="1"
                defaultChecked={history}
              />
              Show historical / superseded
            </label>
            <button>Apply filters</button>
            <Link href="/policies">Reset</Link>
          </form>
          <div className="result-line">
            <p role="status">
              {total === 1
                ? "1 policy"
                : total
                  ? `Showing ${start + 1}–${Math.min(start + size, total)} of ${total} policies`
                  : all.length
                    ? "No policies match these filters."
                    : "No policies have been published yet."}
            </p>
          </div>
          <ul>
            {matches.slice(start, start + size).map((p) => (
              <li key={p.slug}>
                <div>
                  <p className="where">
                    {p.jurisdiction_name} · {label(p.instrument_type)}
                  </p>
                  <h2>
                    <Link
                      href={"/policies/" + encodeURIComponent(p.slug ?? "")}
                    >
                      {p.title}
                    </Link>
                  </h2>
                  <p>
                    {[
                      (p.topics ?? []).map(label).join(" / "),
                      p.last_development_on &&
                        `Latest development ${dateLabel(p.last_development_on)}`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <span className="status">{label(p.status)}</span>
              </li>
            ))}
          </ul>
          {pages > 1 && (
            <nav aria-label="Pagination">
              {page > 1 && <Link href={href(page - 1)}>Previous</Link>} Page{" "}
              {page} of {pages}{" "}
              {page < pages && <Link href={href(page + 1)}>Next</Link>}
            </nav>
          )}
        </>
      )}
    </main>
  );
}
