import Link from "next/link";
import {
  summarize,
  attentionRows,
  attentionGroups,
  type Attention,
} from "@/lib/document-index";
import { placeUrl, regimeNames, placeOrder } from "@/lib/places";
import { dateLabel, label } from "@/lib/format";
import type { DocumentRecord } from "@/lib/public-records";

type Summary = ReturnType<typeof summarize>;
export function StatusMix({ summary }: { summary: Summary }) {
  return (
    <span className="mix">
      {summary.statuses.length
        ? summary.statuses.map(([status, count]) => (
            <span key={status} className="badge">
              {label(status)} {count}
            </span>
          ))
        : "None recorded"}
    </span>
  );
}
export function ScopeNote({ code }: { code: string }) {
  if (code !== "EU" && code !== "EA") return null;
  return (
    <p className="quiet">
      {code === "EU"
        ? "EU legislation such as MiCA applies across all EU member states. ECB publications are listed separately under Euro area."
        : "ECB and Eurosystem publications cover the euro-area countries. EU-wide legislation is listed under European Union."}
    </p>
  );
}
export function SummaryFacts({ summary: s }: { summary: Summary }) {
  return (
    <>
      <p>
        Derived from the published documents listed below.{" "}
        {s.count < 3 &&
          "Limited coverage. These records may not reflect the wider framework."}
      </p>
      <dl className="facts">
        <dt>Published documents</dt>
        <dd>{s.count}</dd>
        <dt>Document statuses</dt>
        <dd>
          <StatusMix summary={s} />
        </dd>
        <dt>Latest publication</dt>
        <dd>{dateLabel(s.latest)}</dd>
        <dt>Next effective date</dt>
        <dd>{s.next ? dateLabel(s.next) : "None recorded"}</dd>
        <dt>Lead authorities</dt>
        <dd>{s.authorities.join(" · ") || "None recorded"}</dd>
      </dl>
    </>
  );
}
export function AttentionLists({
  rows,
  today,
}: {
  rows: DocumentRecord[];
  today: string;
}) {
  return (
    <section aria-labelledby="attention">
      <h2 id="attention">Needs attention</h2>
      <div className="attention">
        {(Object.keys(attentionGroups) as Attention[]).map((group) => {
          const list = attentionRows(rows, group, today);
          return (
            <div key={group}>
              <h3>{attentionGroups[group]}</h3>
              <p className="basis">
                {
                  {
                    effective: "By effective date, soonest first",
                    consultation:
                      "By recorded status. Check the original for closing dates.",
                    recent: "Latest documents by publication date",
                  }[group]
                }
              </p>
              {!list.length ? (
                <p>None recorded</p>
              ) : (
                <ul>
                  {list.slice(0, 5).map((r) => (
                    <li key={r.slug}>
                      <small>
                        {regimeNames[r.jurisdiction_code!] ??
                          r.jurisdiction_name}{" "}
                        · {r.lead_authority || "Authority not stated"}
                      </small>
                      <Link
                        href={"/policies/" + encodeURIComponent(r.slug!)}
                        prefetch={false}
                      >
                        {r.title}
                      </Link>
                      <div>
                        <span className="badge">{label(r.status)}</span>{" "}
                        <small>
                          {group === "effective"
                            ? "Effective " + dateLabel(r.effective_on)
                            : group === "consultation"
                              ? "Closing date not recorded"
                              : r.published
                                ? "Published " + dateLabel(r.published)
                                : "Publication date not stated"}
                        </small>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <Link
                className="all-link"
                href={"/documents?attention=" + group}
                prefetch={false}
              >
                View all{" "}
                {group === "effective"
                  ? "future effective dates"
                  : group === "consultation"
                    ? "open consultations"
                    : "by publication date"}{" "}
                ({list.length}) →
              </Link>
            </div>
          );
        })}
      </div>
    </section>
  );
}
export function Coverage({
  rows,
  refs,
  today,
}: {
  rows: DocumentRecord[];
  refs: { code: string; name: string }[];
  today: string;
}) {
  const names = new Map(refs.map((r) => [r.code, r.name]));
  for (const row of rows)
    names.set(row.jurisdiction_code!, row.jurisdiction_name!);
  const places = [...names]
    .map(([code, name]) => ({ code, name }))
    .sort(placeOrder);
  return (
    <section aria-labelledby="coverage">
      <div className="line">
        <h2 id="coverage">Jurisdiction status overview</h2>
        <Link href="/jurisdictions">All jurisdictions →</Link>
      </div>
      <p>
        Statuses describe individual published documents. They do not establish
        a jurisdiction’s regulatory position.
      </p>
      <table className="coverage" aria-labelledby="coverage">
        <thead>
          <tr>
            {[
              "Jurisdiction or regime",
              "Documents",
              "Document statuses",
              "Latest publication",
              "Next effective date",
            ].map((k) => (
              <th key={k} scope="col">
                {k}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {places.map(({ code, name }) => {
            const s = summarize(
              rows.filter((r) => r.jurisdiction_code === code),
              today,
            );
            return (
              <tr key={code}>
                <th scope="row" className={code === "EA" ? "nested" : ""}>
                  <Link prefetch={false} href={placeUrl(code)}>
                    {code === "AE"
                      ? "United Arab Emirates — Federal"
                      : (regimeNames[code] ?? name)}
                  </Link>
                </th>
                <td>
                  <small>Documents </small>
                  {s.count}
                </td>
                <td>
                  <small>Document statuses </small>
                  <StatusMix summary={s} />
                </td>
                <td>
                  <small>Latest publication </small>
                  {s.latest ? dateLabel(s.latest) : "None recorded"}
                </td>
                <td>
                  <small>Next effective date </small>
                  {s.next ? dateLabel(s.next) : "None recorded"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
