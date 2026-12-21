import { siteMetadata } from "@/lib/site";
import Link from "next/link";
import { notFound } from "next/navigation";
import { catalog, label, dateLabel } from "@/lib/catalog";
import { detail, citation } from "@/lib/policy-detail";
import "../policies.css";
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
    return href ? [{ ...s, href }] : [];
  });
  const facts = [
    ["Jurisdiction", p.jurisdiction_name],
    ["Lead authority", p.lead_authority],
    ["Topics", p.topics?.map(label).join(", ")],
    ["Announced", dateLabel(p.announced_on)],
    ["Effective", dateLabel(p.effective_on)],
    [
      "Next milestone",
      [p.next_milestone, p.next_milestone_on && dateLabel(p.next_milestone_on)]
        .filter(Boolean)
        .join(" · "),
    ],
  ];
  return (
    <main id="content" className="wrap directory">
      <nav aria-label="Publication">
        <Link href="/">Home</Link> / <Link href="/policies">Policy index</Link>
      </nav>
      <article>
        {data === undefined && (
          <p role="alert">Full details are temporarily unavailable.</p>
        )}
        <Link
          href={{ pathname: "/compare", query: { a: slug } }}
          className="inline-block mb-5"
        >
          Compare this policy
        </Link>
        <p className="where">
          {label(p.instrument_type)} ·{" "}
          <span className="status">{label(p.status)}</span>
        </p>
        <h1>{p.title}</h1>
        <dl>
          {facts.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v || "Not stated"}</dd>
            </div>
          ))}
        </dl>
        <section>
          <h2>Summary</h2>
          <p>{data?.summary || "No public summary available."}</p>
        </section>
        <section>
          <h2>Key provisions</h2>
          <p>{data?.key_provisions || "No public provisions available."}</p>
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
        <section>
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
      </article>
    </main>
  );
}
