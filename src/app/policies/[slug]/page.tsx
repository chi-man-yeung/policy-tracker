import { siteMetadata } from "@/lib/site";
import Link from "next/link";
import { notFound } from "next/navigation";
import { catalog, label, dateLabel } from "@/lib/catalog";
import { detail, citation } from "@/lib/policy-detail";
import { Crumbs } from "../../brief";
import { relatedDocuments } from "@/lib/document-index";
import { publicationValue } from "@/lib/format";
import { publicationDate } from "@/lib/public-records";
import { placeUrl, regimeNames } from "@/lib/places";
export const dynamic = "force-dynamic";
export const metadata = siteMetadata("Policy details");
export default async function PolicyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const rows = await catalog();
  if (!rows)
    return (
      <main id="content" className="wrap directory">
        <h1>Policy details</h1>
        <p role="alert">Policy details are temporarily unavailable.</p>
        <Link href="/policies">Policy index</Link>
      </main>
    );
  const p = rows.find((row) => row.slug === slug);
  if (!p) notFound();
  const data = await detail(slug);
  if (data === null) notFound();
  const sources = data?.sources.flatMap((s) => {
    const href = citation(s.url);
    return href ? [{ ...s, href, published_on: publicationValue(s) }] : [];
  });
  const related = relatedDocuments(p, rows);
  const code = p.jurisdiction_code!;
  return (
    <main className="wrap brief narrow" id="content">
      <Crumbs
        links={[[placeUrl(code), regimeNames[code] ?? p.jurisdiction_name!]]}
        current="Document"
      />
      <article>
        <h1>{p.title}</h1>
        {p.status === "superseded" && (
          <p className="badge">
            Superseded{" "}
            {[
              p.superseded_reason && label(p.superseded_reason),
              p.supersedes_text,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        )}
        {p.consultation_closes_on && (
          <p>Consultation closes {dateLabel(p.consultation_closes_on)}</p>
        )}
        {p.application_date && (
          <p>Application date {dateLabel(p.application_date)}</p>
        )}
        {p.attribution_caveat && (
          <p>The views expressed may not represent official policy.</p>
        )}
        <p className="by">
          {p.lead_authority || "Authority not stated"} ·{" "}
          {dateLabel(publicationDate(data))}{" "}
          <span className="badge">{label(p.status)}</span>
        </p>
        <p>
          {[
            label(p.instrument_type),
            p.topics?.map(label).join(", "),
            p.announced_on && "Announced " + dateLabel(p.announced_on),
            p.effective_on && "Effective " + dateLabel(p.effective_on),
            p.next_milestone,
            p.next_milestone_on && dateLabel(p.next_milestone_on),
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {data === undefined && (
          <p role="alert">Full details are temporarily unavailable.</p>
        )}
        <section>
          <h2>Summary</h2>
          {p.summary_ai && p.ai_summary_source && (
            <small className="badge">
              {p.ai_summary_source === "fulltext" ? "Full text" : "Metadata"}
            </small>
          )}
          <p>
            {p.summary_ai || data?.summary || "No public summary available."}
          </p>
          {!!p.key_points?.length && (
            <ul>
              {p.key_points.map((point, index) => (
                <li key={index}>{point}</li>
              ))}
            </ul>
          )}
        </section>
        <section>
          <h2>Key requirements and findings</h2>
          <p>{data?.key_provisions || "No public provisions available."}</p>
        </section>
        <section className="sources">
          <h2>Primary sources</h2>
          {sources?.length ? (
            <ul>
              {sources.map((s, i) => (
                <li key={i}>
                  <a href={s.href} rel="noreferrer">
                    {s.title || new URL(s.href).hostname}
                  </a>
                  {s.published_on && (
                    <time dateTime={s.published_on}>
                      {dateLabel(s.published_on)}
                    </time>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p>No public source links available.</p>
          )}
        </section>
        <section>
          <h2>Developments</h2>
          {data?.developments.length ? (
            <ol>
              {data.developments.map((d, i) => (
                <li key={i}>
                  <time dateTime={d.occurred_on}>
                    {dateLabel(d.occurred_on)}
                  </time>
                  <div>
                    <h3>{d.title}</h3>
                    {d.summary && <p>{d.summary}</p>}
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p>
              {p.last_development_on
                ? "Latest development recorded on " +
                  dateLabel(p.last_development_on) +
                  ". Details unavailable."
                : "No published developments."}
            </p>
          )}
        </section>
        <Link href={{ pathname: "/compare", query: { a: slug } }}>
          Compare this policy
        </Link>
        {related.length > 0 && (
          <section>
            <h2>Related documents</h2>
            <p>Shared topic and jurisdiction</p>
            <ul>
              {related.map((r) => (
                <li key={r.slug}>
                  <Link href={"/policies/" + encodeURIComponent(r.slug!)}>
                    {r.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </article>
    </main>
  );
}
