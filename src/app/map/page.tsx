import Link from "next/link";
import { Crumbs } from "../brief";
import { Coverage, ScopeNote } from "../status-summary";
import { siteMetadata } from "@/lib/site";
import { assessments } from "@/lib/framework-read";
import { jurisdictions } from "@/lib/catalog";
import { documents } from "@/lib/public-records";
import { definitions } from "@/lib/frameworks";
import { placeOrder, placeUrl, regimeNames } from "@/lib/places";
import { Interactive } from "./interactive";
import "../policies/policies.css";
import "./map.css";
export const dynamic = "force-dynamic";
export const metadata = siteMetadata("World map");
export default async function WorldMap() {
  const [rows, refs, docs] = await Promise.all([
    assessments(),
    jurisdictions(),
    documents(),
  ]);
  const visibleRefs = [...(refs ?? [])];
  if (!visibleRefs.some((r) => r.code === "BR"))
    visibleRefs.push({ code: "BR", name: "Brazil" });
  const names = Object.fromEntries(
    visibleRefs.map((r) => [r.code, regimeNames[r.code] ?? r.name]),
  );
  return (
    <main id="content" className="wrap brief">
      <Crumbs
        links={[["/jurisdictions", "Jurisdictions"]]}
        current="World map"
      />
      <h1>Framework status</h1>
      <p>
        Assessments are reviewed against their cited sources.{" "}
        <a href="#framework-table">Skip to the table</a>
      </p>
      {!rows ? (
        <p role="alert">Framework assessments are temporarily unavailable.</p>
      ) : (
        <>
          <Interactive rows={rows} names={names} />
          <section id="framework-table">
            <h2>Jurisdictions and regimes</h2>
            <table className="framework-table">
              <thead>
                <tr>
                  <th>Jurisdiction</th>
                  <th>Status and instruments</th>
                  <th>Summary and evidence</th>
                </tr>
              </thead>
              <tbody>
                {visibleRefs
                  .slice()
                  .sort(placeOrder)
                  .map(({ code, name }) => {
                    const r = rows.find((x) => x.code === code);
                    return (
                      <tr key={code}>
                        <th scope="row">
                          <Link href={placeUrl(code)}>
                            {regimeNames[code] ?? name}
                          </Link>
                        </th>
                        <td>
                          {r ? (
                            <>
                              {definitions[r.status][0]}
                              <p>{r.instruments}</p>
                              <p>{r.regulator}</p>
                              <p>{r.effective}</p>
                            </>
                          ) : ["TH", "ID", "BR"].includes(code) ? (
                            "Assessment pending verification"
                          ) : (
                            "No verified assessment"
                          )}
                        </td>
                        <td>
                          {r ? (
                            <>
                              <p>{r.summary}</p>
                              <p>{r.development}</p>
                              <p>Verified {r.verified_on}</p>
                              {r.sources.map((s) => (
                                <p key={s}>
                                  <a href={s} rel="noreferrer">
                                    Primary source
                                  </a>
                                </p>
                              ))}
                            </>
                          ) : (
                            "Coverage is limited."
                          )}
                          <ScopeNote code={code} />
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </section>
        </>
      )}
      {docs && (
        <Coverage
          rows={docs.records}
          refs={refs ?? []}
          today={new Date().toISOString().slice(0, 10)}
        />
      )}
    </main>
  );
}
