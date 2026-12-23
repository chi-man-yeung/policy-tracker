import { siteMetadata } from "@/lib/site";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SummaryFacts } from "../../status-summary";
import Library from "../../documents/library";
import { currentDocument, summarize } from "@/lib/document-index";
import { jurisdictions } from "@/lib/catalog";
import {
  documents,
  libraryRow,
  type DocumentRecord,
} from "@/lib/public-records";
import { citation } from "@/lib/policy-detail";
import { displayCode, placeUrl, regimeNames, visiblePlace } from "@/lib/places";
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
  if (!visiblePlace(code)) notFound();
  if (code !== displayCode(code)) redirect(placeUrl(code));
  const group = jurisdictionGroup(code);
  const [result, refs] = await Promise.all([
    documents((r) => jurisdictionGroup(r.jurisdiction_code!) === group),
    jurisdictions(),
  ]);
  const rows = result?.records ?? [];
  const profile = refs?.find((p) => p.code === code);
  if (!result || (!rows.length && !refs))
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
  const sections =
    code === "AE"
      ? regimes.filter(
          (k) =>
            refs?.some((r) => r.code === k) ||
            rows.some((r) => r.jurisdiction_code === k),
        )
      : [code];
  const today = new Date().toISOString().slice(0, 10);
  return (
    <main id="content" className="wrap brief narrow">
      <Crumbs
        links={
          code === "EA"
            ? [
                ["/jurisdictions", "Jurisdictions"],
                ["/jurisdictions/EU", "European Union"],
              ]
            : [["/jurisdictions", "Jurisdictions"]]
        }
        current={name!}
      />
      <h1>{name}</h1>

      <Warning incomplete={result.incomplete} />
      {code === "AE" && (
        <nav className="jump" aria-label="UAE regimes">
          {sections.map((key) => (
            <a href={"#" + key} key={key}>
              {
                ["Federal", "ADGM", "DIFC", "Dubai excluding DIFC"][
                  regimes.indexOf(key)
                ]
              }
            </a>
          ))}
        </nav>
      )}
      {sections.map((key) => {
        const list = rows.filter((r) =>
          key === "EU"
            ? ["EU", "EA"].includes(r.jurisdiction_code!)
            : r.jurisdiction_code === key,
        );
        const current = list.filter(currentDocument);
        const events = policyEvents(current);
        return (
          <section className="regime" id={key} key={key}>
            <h2>{regimeNames[key] ?? "Policy oversight"}</h2>
            <SummaryFacts summary={summarize(list, today)} />
            <Overview rows={current} code={key} />
            <h3>Documents ({current.length})</h3>
            {list.length ? (
              <>
                <Library
                  initial={{}}
                  scope={key}
                  records={list.map(libraryRow)}
                />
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
