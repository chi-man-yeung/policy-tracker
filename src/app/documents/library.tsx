"use client";
import { useState } from "react";
import Link from "next/link";
import {
  filterKeys,
  matchesDocument,
  type IndexedDocument,
  type Filters,
  type Attention,
} from "@/lib/document-index";
import { regimeNames } from "@/lib/places";
import { label, dateLabel } from "@/lib/format";
import { Glass } from "../navigation";

type RecordRow = IndexedDocument & { original?: string };
export default function Library({
  records,
  initial,
  attention,
  scope,
}: {
  records: RecordRow[];
  initial: Filters;
  attention?: Attention;
  scope?: string;
}) {
  const [filters, set] = useState(initial);
  const [limit, show] = useState(20);
  const [historical, setHistorical] = useState(false);
  const [market, setMarket] = useState(false);
  function update(next: Filters) {
    set(next);
    show(20);
    if (scope) return;
    const query = new URLSearchParams(
      Object.entries(next).filter(([, value]) => value),
    );
    if (attention) query.set("attention", attention);
    history.replaceState(
      null,
      "",
      query.size ? "/documents?" + query : "/documents",
    );
  }
  const options = filterKeys
    .filter((k) => !scope || k !== "jurisdiction")
    .map((key) => {
      const values = new Map<string, string>();
      for (const row of records) {
        if (key === "topic") {
          for (const topic of row.topics) values.set(topic, label(topic));
        } else if (key === "jurisdiction")
          values.set(
            row.jurisdiction,
            regimeNames[row.jurisdiction] ?? row.place,
          );
        else {
          const value = row[key];
          if (value) values.set(value, key === "status" ? label(value) : value);
        }
      }
      return { key, values };
    });
  const eligible = records.filter(
    (row) =>
      (historical || row.status !== "superseded") &&
      (market || row.sourceTier !== "market_intelligence"),
  );
  const matches = eligible.filter((row) => matchesDocument(row, filters));
  const seen = new Set<string>();
  return (
    <>
      <div className="find">
        <Glass />
        <input
          type="search"
          id={scope ? "search-" + scope : "search"}
          aria-label={
            scope ? "Search documents in " + scope : "Search documents"
          }
          placeholder="Search by title, authority or keyword…"
          maxLength={120}
          value={filters.q ?? ""}
          onChange={(e) => update({ ...filters, q: e.target.value })}
        />
      </div>
      <div className="filters" aria-label="Document filters">
        <div className="controls">
          {options.map(({ key, values }) => (
            <label key={key}>
              {label(key)}
              <select
                name={key}
                value={filters[key] ?? ""}
                onChange={(e) => update({ ...filters, [key]: e.target.value })}
              >
                <option value="">All</option>
                {[...values]
                  .sort((a, b) =>
                    key === "year"
                      ? b[0].localeCompare(a[0])
                      : a[1].localeCompare(b[1], "en"),
                  )
                  .map(([value, name]) => (
                    <option key={value} value={value}>
                      {name}
                    </option>
                  ))}
              </select>
            </label>
          ))}
        </div>
      </div>
      <div className="tags">
        <label>
          <input
            type="checkbox"
            checked={historical}
            onChange={(e) => {
              setHistorical(e.target.checked);
              show(20);
            }}
          />{" "}
          Show historical / superseded
        </label>
        {records.some((row) => row.sourceTier === "market_intelligence") && (
          <label>
            <input
              type="checkbox"
              checked={market}
              onChange={(e) => {
                setMarket(e.target.checked);
                show(20);
              }}
            />{" "}
            Include market intelligence
          </label>
        )}
        {options.map(
          ({ key, values }) =>
            filters[key] && (
              <button
                key={key}
                aria-label={
                  "Remove " +
                  key +
                  " filter, " +
                  (values.get(filters[key]!) ?? filters[key])
                }
                onClick={() => update({ ...filters, [key]: "" })}
              >
                {values.get(filters[key]!) ?? filters[key]} ×
              </button>
            ),
        )}
        {Object.values(filters).some(Boolean) && (
          <button onClick={() => update({})}>Clear all</button>
        )}
      </div>
      <p role="status">
        {matches.length
          ? matches.length +
            " of " +
            eligible.length +
            " documents · " +
            (attention === "effective"
              ? "Soonest effective date first"
              : attention === "consultation"
                ? "Soonest closing date first"
                : "Latest publication first")
          : "No matching documents. Try fewer filters."}
      </p>
      <ul className="results">
        {matches.slice(0, limit).map((row) => {
          const original =
            row.original && !seen.has(row.original) ? row.original : null;
          if (original) seen.add(original);
          return (
            <li key={row.slug}>
              <time>
                {attention === "effective"
                  ? "Effective " + dateLabel(row.effective)
                  : attention === "consultation"
                    ? row.closes
                      ? "Closes " + dateLabel(row.closes)
                      : "Closing date not stated"
                    : row.published
                      ? "Published " + dateLabel(row.published)
                      : "Publication date not stated"}
              </time>
              <div>
                <Link
                  prefetch={false}
                  href={"/policies/" + encodeURIComponent(row.slug)}
                >
                  {row.title}
                </Link>
                <small>
                  {[
                    scope ? null : (regimeNames[row.jurisdiction] ?? row.place),
                    row.authority,
                    label(row.type),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                  {original && (
                    <>
                      {" "}
                      ·{" "}
                      <a rel="noreferrer" href={original}>
                        Original
                      </a>
                    </>
                  )}
                </small>
              </div>
              <span className="badge">{label(row.status)}</span>
            </li>
          );
        })}
      </ul>
      {matches.length > limit && (
        <button onClick={() => show(limit + 20)}>Show more documents</button>
      )}
    </>
  );
}
