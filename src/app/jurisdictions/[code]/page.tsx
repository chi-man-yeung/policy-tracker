import { siteMetadata } from "@/lib/site";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { profiles } from "@/lib/profiles";
import { label, dateLabel } from "@/lib/catalog";
import { documents, type DocumentRecord } from "@/lib/public-records";
import { citation } from "@/lib/policy-detail";
import { placeUrl, regimeNames } from "@/lib/places";
import { regimes, jurisdictionGroup, policyEvents } from "@/lib/document-index";
import { Crumbs, EventList, Warning } from "../../brief";
export const dynamic = "force-dynamic";
export const metadata = siteMetadata("Jurisdiction profile");
function Overview({ rows, code }: { rows: DocumentRecord[]; code: string }) {
  const material = rows
    .filter(
      (r) =>
        r.data?.summary?.trim() && r.data.sources.some((s) => citation(s.url)),
    )
    .sort(
      (a, b) =>
        Number(b.status === "in_force") - Number(a.status === "in_force"),
    );
  const currency =
    code === "AE" &&
    material
      .map((r) => {
        const clauses = [r.data?.summary, r.data?.key_provisions]
          .join("\n")
          .split(/;|\n|(?<=\.)\s+/)
          .map((s) => s.trim());
        return {
          r,
          local: clauses.find((c) => /licensed AED tokens/i.test(c)),
          foreign: clauses.find((c) => /registered foreign tokens/i.test(c)),
        };
      })
      .find((item) => item.local && item.foreign);
  return (
    <>
      {material.length < 2 ? (
        <p>Too little published material for a framework overview.</p>
      ) : (
        <>
          <h3>Framework overview</h3>
          <p className="quiet">Excerpts from published summaries</p>
          {material.slice(0, 2).map((r) => (
            <blockquote key={r.slug}>
              <p>{r.data!.summary!.split(/(?<=\.)\s+(?=[A-Z][a-z])/)[0]}</p>
              <span className="badge">{label(r.status)}</span>{" "}
              <Link href={"/policies/" + encodeURIComponent(r.slug!)}>
                {r.title}
              </Link>{" "}
              ·{" "}
              <a
                href={citation(
                  r.data!.sources.find((s) => citation(s.url))!.url,
                )!}
                rel="noreferrer"
              >
                Primary source
              </a>
            </blockquote>
          ))}
        </>
      )}
      {currency && (
        <>
          <h3>Dirham and foreign payment tokens</h3>
          <dl>
            <dt>Dirham (AED)</dt>
            <dd>{currency.local}</dd>
            <dt>Foreign currency</dt>
            <dd>{currency.foreign}</dd>
          </dl>
          <Link href={"/policies/" + encodeURIComponent(currency.r.slug!)}>
            {currency.r.title}
          </Link>
        </>
      )}
    </>
  );
}
export default async function Jurisdiction({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const group = jurisdictionGroup(code);
  const [result, profilesList] = await Promise.all([
    documents((r) => jurisdictionGroup(r.jurisdiction_code!) === group),
    profiles(),
  ]);
  const rows = result?.records ?? [];
  const profile = profilesList?.find((p) => p.code === code);
  if (!result || (!rows.length && !profilesList))
    return (
      <main id="content" className="wrap brief">
        <p role="alert">Jurisdiction temporarily unavailable.</p>
      </main>
    );
  if (
    !profile &&
    !rows.some((r) => r.jurisdiction_code === code) &&
    !(code === "AE" && rows.length)
  )
    notFound();
  if (code !== group) redirect(placeUrl(code));
  const name =
    code === "AE"
      ? "United Arab Emirates"
      : (profile?.name ?? rows[0]?.jurisdiction_name);
  const sections = code === "AE" ? regimes : [code];
  return (
    <main id="content" className="wrap brief narrow">
      <Crumbs links={[["/jurisdictions", "Jurisdictions"]]} current={name!} />
      <h1>{name}</h1>
      <Warning incomplete={result.incomplete} />
      {code === "AE" && (
        <nav className="jump" aria-label="UAE regimes">
          {sections.map((key, i) => (
            <a href={"#" + key} key={key}>
              {["Federal", "ADGM", "DIFC", "Dubai excluding DIFC"][i]}
            </a>
          ))}
        </nav>
      )}
      {sections.map((key) => {
        const list = rows.filter((r) => r.jurisdiction_code === key);
        const events = policyEvents(list);
        return (
          <section className="regime" id={key} key={key}>
            <h2>{regimeNames[key] ?? "Policy oversight"}</h2>
            <p>
              {[
                ...new Set(list.map((r) => r.lead_authority).filter(Boolean)),
              ].join(" · ")}
            </p>
            <Overview rows={list} code={key} />
            <h3>Documents ({list.length})</h3>
            {list.length ? (
              <>
                <ul className="results">
                  {list.map((r) => (
                    <li key={r.slug}>
                      <time>{dateLabel(r.published)}</time>
                      <Link
                        href={"/policies/" + encodeURIComponent(r.slug!)}
                        prefetch={false}
                      >
                        {r.title}
                      </Link>
                      <span className="badge">{label(r.status)}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  href={{
                    pathname: "/documents",
                    query: { jurisdiction: key },
                  }}
                >
                  Browse primary documents
                </Link>
              </>
            ) : (
              <p>No published policies for this jurisdiction.</p>
            )}
            <details open={code !== "AE" && events.length <= 10}>
              <summary>Timeline ({events.length})</summary>
              {events.length ? (
                <EventList events={events} local />
              ) : (
                <p>No dated events.</p>
              )}
            </details>
          </section>
        );
      })}
    </main>
  );
}
