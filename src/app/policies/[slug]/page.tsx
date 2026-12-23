import { siteMetadata } from "@/lib/site";
import Link from "next/link";
import { notFound } from "next/navigation";
import { catalog, label, dateLabel } from "@/lib/catalog";
import { detail } from "@/lib/policy-detail";
import { Crumbs } from "../../brief";
import { relatedDocuments } from "@/lib/document-index";
import { parseRequirements } from "@/lib/requirements";
import { primarySources } from "@/lib/primary-sources";
import "./reader.css";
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
  const sources = primarySources(data?.sources ?? []);
  const requirements = parseRequirements(
    data?.key_provisions ||
      p.key_provisions ||
      "No public provisions available.",
  );
  const provenance = {
    fulltext: "Full text",
    metadata_only: "Metadata only",
    fallback_metadata: "Metadata fallback",
  }[p.ai_summary_source as "fulltext" | "metadata_only" | "fallback_metadata"];
  const related = relatedDocuments(p, rows);
  const code = p.jurisdiction_code!;
  const fields = [
    ["Jurisdiction", regimeNames[code] ?? p.jurisdiction_name],
    ["Regime scope", p.regime_scope ? label(p.regime_scope) : null],
    ["Lead authority", p.lead_authority],
    ["Co-authorities", p.co_authorities_text],
    ["Nature", label(p.nature ?? null)],
    ["Instrument", label(p.instrument_subtype || p.instrument_type)],
    ["Scope tags", p.scope_tags?.map(label).join(", ")],
    ["Primary topic", label(p.primary_topic ?? null)],
    ["Reference currency", label(p.reference_currency ?? null)],
    ["Issuer incorporation", label(p.issuer_incorporation_req ?? null)],
    ["Regulated activity", p.regulated_activity?.map(label).join(", ")],
    [
      "Publication",
      dateLabel(publicationDate(data) ?? p.publication_period ?? null),
    ],
    ["Effective date", dateLabel(p.effective_on)],
    ["Application date", dateLabel(p.application_date ?? null)],
    ["Consultation closes", dateLabel(p.consultation_closes_on ?? null)],
  ];
  const context = [
    p.topics?.map(label).join(", "),
    p.announced_on && "Announced " + dateLabel(p.announced_on),
    p.next_milestone,
    p.next_milestone_on && dateLabel(p.next_milestone_on),
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <main className="wrap brief narrow policy-reader" id="content">
      <Crumbs
        links={[[placeUrl(code), regimeNames[code] ?? p.jurisdiction_name!]]}
        current="Document"
      />
      <article>
        <h1>{p.title}</h1>
        <span className="badge reader-status">{label(p.status)}</span>
        {p.status === "superseded" && (
          <aside className="reader-note" aria-label="Historical document">
            <strong>Superseded document</strong>
            {p.superseded_reason && <p>Reason: {label(p.superseded_reason)}</p>}
            {p.supersedes_text && <p>{p.supersedes_text}</p>}
          </aside>
        )}
        <dl className="reader-metadata">
          {fields.map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value || "Not stated"}</dd>
            </div>
          ))}
        </dl>
        {p.attribution_caveat && (
          <p className="reader-note">
            The views expressed may not represent official policy.
          </p>
        )}
        {context && <p className="reader-context">{context}</p>}
        {data === undefined && (
          <p role="alert">Full details are temporarily unavailable.</p>
        )}
        <section>
          <div className="reader-section-heading">
            <h2>Summary</h2>
            {p.summary_ai && provenance && (
              <small className="badge">{provenance}</small>
            )}
          </div>
          <p className="reader-prose">
            {p.summary_ai || data?.summary || "No public summary available."}
          </p>
          {!!p.key_points?.length && (
            <ul className="reader-bullets">
              {p.key_points.map((point, index) => (
                <li key={index}>{point}</li>
              ))}
            </ul>
          )}
        </section>
        <section>
          <h2>Key requirements and findings</h2>
          {requirements.kind === "paragraph" && (
            <p className="reader-prose">{requirements.text}</p>
          )}
          {requirements.kind === "bullets" && (
            <ul className="reader-bullets">
              {requirements.items.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          )}
          {requirements.kind === "structured" && (
            <>
              {requirements.intro && (
                <p className="reader-prose">{requirements.intro}</p>
              )}
              {requirements.fields.length > 0 && (
                <dl className="reader-requirements">
                  {requirements.fields.map(({ label, value }, index) => (
                    <div key={index}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {requirements.callout && (
                <aside className="reader-note">
                  <strong>{requirements.callout.label}</strong>
                  <p>{requirements.callout.value}</p>
                </aside>
              )}
            </>
          )}
        </section>
        <section className="sources">
          <h2>Primary sources</h2>
          {sources.length ? (
            <ul>
              {sources.map((s) => (
                <li key={s.key}>
                  <div>
                    <a href={s.href} target="_blank" rel="noopener noreferrer">
                      {s.title} <span aria-hidden="true">↗</span>
                    </a>
                    <small>{s.subtitle}</small>
                  </div>
                  <span className="badge">{s.badge}</span>
                  {s.published && (
                    <time dateTime={s.published}>{dateLabel(s.published)}</time>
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
