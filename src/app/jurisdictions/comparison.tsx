import Link from "next/link";
import type { ReactNode } from "react";
import { dateLabel, label } from "@/lib/format";
import { definitions, fields, type Assessment } from "@/lib/frameworks";
import { citation } from "@/lib/primary-sources";
import { jurisdictionMetrics } from "@/lib/jurisdiction-metrics";
import type { Policy } from "@/lib/catalog";
import type { PublishedFeatures } from "@/lib/policy-features";
import { placeOrder, regimes } from "@/lib/places";
import "./comparison.css";

type Place = { code: string; name: string };
type Column = Place & {
  assessment: Assessment | undefined;
  policies: Policy[];
  metrics: ReturnType<typeof jurisdictionMetrics> | null;
};
type Metric = [string, (column: Column) => ReactNode];

function options(places: Place[]) {
  return [...places].sort(placeOrder).map(({ code, name }) => (
    <option key={code} value={code}>
      {name}
    </option>
  ));
}

function dated(items: ReturnType<typeof jurisdictionMetrics>["deadlines"]) {
  return items.length ? (
    <ul className="comparison-list">
      {items.map(({ slug, title, date }) => (
        <li key={slug}>
          <time dateTime={date}>{dateLabel(date)}</time>
          <Link href={"/policies/" + encodeURIComponent(slug)}>{title}</Link>
        </li>
      ))}
    </ul>
  ) : (
    "Not stated"
  );
}

export function Comparison({
  places,
  selected,
  history,
  assessments,
  documents,
  features,
}: {
  places: Place[];
  selected: string[];
  history: boolean;
  assessments: Assessment[] | null;
  documents: Policy[] | null;
  features: PublishedFeatures;
}) {
  const today = new Date().toISOString().slice(0, 10);
  const columns: Column[] = places
    .filter(({ code }) => selected.includes(code))
    .sort((a, b) => selected.indexOf(a.code) - selected.indexOf(b.code))
    .map((place) => {
      const policies = (documents ?? []).filter(
        (row) =>
          row.jurisdiction_code === place.code &&
          (history || row.status !== "superseded"),
      );
      return {
        ...place,
        policies,
        assessment: assessments?.find((row) => row.code === place.code),
        metrics: documents ? jurisdictionMetrics(policies, today) : null,
      };
    });

  function documentLink(
    column: Column,
    content: ReactNode,
    filters: Record<string, string> = {},
  ) {
    return (
      <Link
        href={{
          pathname: "/documents",
          query: {
            jurisdiction: column.code,
            exact: "1",
            market: "1",
            history: history ? "1" : undefined,
            ...filters,
          },
        }}
      >
        {content}
      </Link>
    );
  }

  const counts: [
    string,
    "active" | "framework" | "inForce" | "adopted" | "consulting" | "defi",
    Record<string, string>,
  ][] = [
    ["Active documents", "active", { history: "" }],
    ["Primary frameworks", "framework", { nature: "primary_framework" }],
    ["In force", "inForce", { status: "in_force" }],
    ["Adopted pending", "adopted", { status: "adopted" }],
    ["In consultation", "consulting", { status: "in_consultation" }],
    ["DeFi-tagged documents", "defi", { scope_tags: "defi" }],
  ];
  const documentRows: Metric[] = [
    ...(history
      ? [
          [
            "Documents including historical",
            (c: Column) => documentLink(c, c.metrics?.count),
          ] as Metric,
        ]
      : []),
    ...counts.map(([name, key, filters]): Metric => [
      name,
      (c) => documentLink(c, c.metrics?.[key], filters),
    ]),
    [
      "Top primary topics",
      (c) =>
        c.metrics?.topics.length ? (
          <ul className="comparison-list">
            {c.metrics.topics.map(([value, count]) => (
              <li key={value}>
                {documentLink(c, `${label(value)} (${count})`, {
                  primary_topic: value,
                })}
              </li>
            ))}
          </ul>
        ) : (
          "Not stated"
        ),
    ],
    ["Next effective date", (c) => dated(c.metrics?.effective ?? [])],
    ["Next application date", (c) => dated(c.metrics?.application ?? [])],
    ["Open consultation deadlines", (c) => dated(c.metrics?.deadlines ?? [])],
    [
      "Reference currencies",
      (c) =>
        c.metrics?.currencies.length ? (
          <ul className="comparison-list">
            {c.metrics.currencies.map(([value, count]) => (
              <li key={value}>
                {documentLink(c, `${label(value)} (${count})`, {
                  reference_currency: value,
                })}
              </li>
            ))}
          </ul>
        ) : (
          "Not stated"
        ),
    ],
    [
      "Issuer incorporation",
      (c) =>
        c.metrics?.incorporation
          .map(([value, count]) => `${label(value)} (${count})`)
          .join(" · ") || "Not stated",
    ],
  ];
  const assessmentRows: Metric[] = [
    [
      "Status",
      (c) =>
        c.assessment && (
          <span className="badge">
            {definitions[c.assessment.status]?.[0] ?? "Not stated"}
          </span>
        ),
    ],
    ...Object.entries(fields).map(([key, name]): Metric => [
      name,
      (c) => c.assessment?.[key as keyof typeof fields] || "Not stated",
    ]),
    ["Verified date", (c) => dateLabel(c.assessment?.verified_on ?? null)],
    [
      "Primary sources",
      (c) => {
        const sources = (c.assessment?.sources ?? [])
          .map(citation)
          .filter((url): url is string => !!url);
        return sources.length ? (
          <ul className="comparison-list">
            {[...new Set(sources)].map((url, index) => (
              <li key={url}>
                <a href={url} target="_blank" rel="noopener noreferrer">
                  Source {index + 1} · {new URL(url).hostname}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          "Not stated"
        );
      },
    ],
  ];

  const featureGroups = new Map<string, Metric[]>();
  const featureRows = new Map(
    features?.rows.map((row) => [row.policy_id + ":" + row.feature_id, row]),
  );
  let hasFeatures = false;
  for (const definition of features?.definitions ?? []) {
    const group = definition.group_name || "Other features";
    const metrics = featureGroups.get(group) ?? [];
    const cells = new Map(
      columns.map(({ code, policies }) => {
        const values = policies.flatMap((policy) => {
          const row = featureRows.get(policy.id + ":" + definition.id);
          if (!row) return [];
          const value =
            definition.value_type === "bool"
              ? row.value_bool == null
                ? null
                : row.value_bool
                  ? "Yes"
                  : "No"
              : definition.value_type === "number"
                ? row.value_number
                : row.value_text?.trim();
          if (value == null || value === "") return [];
          return [
            {
              policy,
              value,
              asOf: row.as_of,
              source: citation(row.source_url ?? ""),
            },
          ];
        });
        if (values.length) hasFeatures = true;
        return [
          code,
          values.length ? (
            <ul className="comparison-list">
              {values.map(({ policy, value, asOf, source }) => (
                <li key={policy.slug}>
                  <strong>{value}</strong>
                  <Link href={"/policies/" + encodeURIComponent(policy.slug!)}>
                    {policy.title}
                  </Link>
                  <small>
                    As of {dateLabel(asOf)}
                    {source && (
                      <>
                        {" "}
                        ·{" "}
                        <a
                          href={source}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Source
                        </a>
                      </>
                    )}
                  </small>
                </li>
              ))}
            </ul>
          ) : (
            "Not stated"
          ),
        ];
      }),
    );
    metrics.push([definition.name, ({ code }) => cells.get(code)]);
    featureGroups.set(group, metrics);
  }

  function tableRows(
    rows: Metric[],
    unavailable: (column: Column) => string | undefined = () => undefined,
  ) {
    return rows.map(([name, cell]) => (
      <tr key={name}>
        <th scope="row">{name}</th>
        {columns.map((column) => (
          <td key={column.code}>{unavailable(column) ?? cell(column)}</td>
        ))}
      </tr>
    ));
  }

  const uae = places.filter(({ code }) => regimes.includes(code));

  return (
    <section aria-labelledby="comparison">
      <h2 id="comparison">Compare jurisdictions</h2>
      <form
        className="controls jurisdiction-selects"
        key={selected.join(",") + history}
        action="/jurisdictions#comparison"
      >
        {[
          "First jurisdiction",
          "Second jurisdiction",
          "Third jurisdiction (optional)",
        ].map((name, index) => (
          <label key={name}>
            {name}
            <select
              name={"place" + (index + 1)}
              defaultValue={selected[index] ?? ""}
              required={index < 2}
            >
              <option value="">Select a jurisdiction</option>
              {options(places.filter(({ code }) => !regimes.includes(code)))}
              {uae.length > 0 && (
                <optgroup label="United Arab Emirates">{options(uae)}</optgroup>
              )}
            </select>
          </label>
        ))}
        <label className="comparison-toggle">
          <input
            type="checkbox"
            name="history"
            value="1"
            defaultChecked={history}
          />
          Show historical / superseded
        </label>
        <button>Compare</button>
      </form>
      {columns.length >= 2 ? (
        <div
          className="jurisdiction-matrix"
          role="region"
          aria-label="Jurisdiction comparison"
          tabIndex={0}
        >
          <table>
            <thead>
              <tr>
                <th scope="col">Measure</th>
                {columns.map(({ code, name }) => (
                  <th scope="col" key={code}>
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="matrix-group">
                <th scope="rowgroup" colSpan={columns.length + 1}>
                  Published framework assessment
                </th>
              </tr>
              {tableRows(assessmentRows, (c) =>
                assessments
                  ? c.assessment
                    ? undefined
                    : "No published assessment"
                  : "Assessments unavailable",
              )}
            </tbody>
            <tbody>
              <tr className="matrix-group">
                <th scope="rowgroup" colSpan={columns.length + 1}>
                  Published documents
                </th>
              </tr>
              {tableRows(documentRows, (c) =>
                c.metrics ? undefined : "Documents unavailable",
              )}
            </tbody>
            {!hasFeatures ? (
              <tbody>
                <tr>
                  <th scope="row">Policy features</th>
                  <td colSpan={columns.length}>
                    {features
                      ? "No published policy features are recorded for these jurisdictions."
                      : "Policy features unavailable."}
                  </td>
                </tr>
              </tbody>
            ) : (
              [...featureGroups].map(([name, rows]) => (
                <tbody key={name}>
                  <tr className="matrix-group">
                    <th scope="rowgroup" colSpan={columns.length + 1}>
                      Policy features · {name}
                    </th>
                  </tr>
                  {tableRows(rows)}
                </tbody>
              ))
            )}
          </table>
        </div>
      ) : (
        <p>Select at least two distinct jurisdictions to compare.</p>
      )}
    </section>
  );
}
