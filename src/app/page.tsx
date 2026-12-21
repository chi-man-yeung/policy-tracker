import Link from "next/link";
import { subtitle } from "@/lib/site";
import { documents } from "@/lib/public-records";
import { places, placeUrl } from "@/lib/places";
import { policyEvents, comingIntoEffect } from "@/lib/document-index";
import { EventList, Warning } from "./brief";
import { Glass } from "./navigation";
export const dynamic = "force-dynamic";
export default async function Home() {
  const result = await documents();
  const rows = result?.records ?? [];
  const groups = places(rows);
  const today = new Date().toISOString().slice(0, 10);
  const recent = policyEvents(rows)
    .filter((e) => e.date <= today)
    .slice(0, 5);
  const soon = policyEvents(comingIntoEffect(rows, today))
    .filter((e) => e.kind === "Effective date")
    .reverse();
  return (
    <main id="content" className="wrap brief">
      <div className="line">
        <h1>Policy oversight</h1>
        <span className="quiet">{subtitle}</span>
      </div>
      <form role="search" action="/documents" className="find">
        <Glass />
        <input
          type="search"
          aria-label="Search site"
          name="q"
          placeholder="Search policy documents…"
          maxLength={120}
        />
        <button>Search</button>
      </form>
      {!result ? (
        <p role="alert">
          Published policies are temporarily unavailable.{" "}
          <Link href="/">Try again</Link>
        </p>
      ) : (
        <>
          <Warning incomplete={result.incomplete} />
          <div className="counts">
            <span>
              <b>{rows.length}</b>{" "}
              {rows.length === 1 ? "document" : "documents"}
            </span>
            <span>
              <b>{groups.length}</b> jurisdictions &amp; groups
            </span>
            <span>
              <b>
                {
                  new Set(rows.map((p) => p.lead_authority).filter(Boolean))
                    .size
                }
              </b>{" "}
              lead authorities
            </span>
          </div>
          {!rows.length ? (
            <p>No policies have been published yet.</p>
          ) : (
            <>
              <section>
                <div className="line">
                  <h2>Browse by jurisdiction</h2>
                  <Link href="/jurisdictions">All jurisdictions →</Link>
                </div>
                <div className="places">
                  {groups.map((p) => (
                    <Link key={p.code} prefetch={false} href={placeUrl(p.code)}>
                      {p.name}
                      <span>{p.count}</span>
                    </Link>
                  ))}
                </div>
              </section>
              <div className="columns">
                <section>
                  <h2>Recent updates</h2>
                  {recent.length ? (
                    <EventList events={recent} />
                  ) : (
                    <p>No dated updates.</p>
                  )}
                  <Link href="/timeline">Full timeline →</Link>
                </section>
                <section>
                  <h2>Coming into effect soon</h2>
                  <p>
                    Next 90 days · {soon.length}{" "}
                    {soon.length === 1 ? "document" : "documents"}
                  </p>
                  {soon.length ? (
                    <EventList events={soon} />
                  ) : (
                    <p>No effective dates recorded in this period.</p>
                  )}
                </section>
              </div>
            </>
          )}
        </>
      )}
      <section className="line later">
        <h2>Market data oversight</h2>
        <span>Coming later</span>
      </section>
    </main>
  );
}
