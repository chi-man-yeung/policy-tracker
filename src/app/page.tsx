import Link from "next/link";
import { subtitle } from "@/lib/site";
import { documents } from "@/lib/public-records";
import { jurisdictions } from "@/lib/catalog";
import { DailyNews } from "./daily-news";
import { AttentionLists, Coverage } from "./status-summary";
import { Suspense } from "react";

import { Warning } from "./brief";
import { Glass } from "./navigation";
export const dynamic = "force-dynamic";
export default async function Home() {
  const [result, refs] = await Promise.all([documents(), jurisdictions()]);
  const rows = result?.records ?? [];

  const today = new Date().toISOString().slice(0, 10);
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
          {!rows.length && <p>No policies have been published yet.</p>}
          <AttentionLists rows={rows} today={today} />
          {!refs && (
            <p role="alert">Jurisdictions without documents may be missing.</p>
          )}
          <Coverage rows={rows} today={today} refs={refs ?? []} />
          <Suspense fallback={null}>
            <DailyNews />
          </Suspense>
          <div className="counts">
            <span>
              <b>{rows.length}</b> published documents
            </span>
            <span>
              <b>{new Set(rows.map((r) => r.jurisdiction_code)).size}</b>{" "}
              jurisdictions and regimes with documents
            </span>
            <span>
              <b>
                {
                  new Set(rows.map((r) => r.lead_authority).filter(Boolean))
                    .size
                }
              </b>{" "}
              lead authorities
            </span>
            <Link href="/timeline">Full timeline →</Link>
          </div>
        </>
      )}
      <section className="line later">
        <h2>Market data oversight</h2>
        <span>Coming later</span>
      </section>
    </main>
  );
}
