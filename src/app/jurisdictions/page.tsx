import { siteMetadata } from "@/lib/site";
import { assessments } from "@/lib/framework-read";
import { jurisdictions } from "@/lib/catalog";
import { Crumbs } from "../brief";
import { Interactive } from "../map/interactive";
import { Comparison } from "./comparison";
import { regimeNames } from "@/lib/places";
import "../map/map.css";
export const dynamic = "force-dynamic";
export const metadata = siteMetadata("Jurisdictions");
export default async function Jurisdictions() {
  const [rows, refs] = await Promise.all([assessments(), jurisdictions()]);
  const names = Object.fromEntries(
    (refs ?? [])
      .filter((r) => r.code !== "EA" && r.code !== "TW")
      .map((r) => [r.code, regimeNames[r.code] ?? r.name]),
  );
  return (
    <main id="content" className="wrap brief">
      <Crumbs current="Jurisdictions" />
      <h1>Jurisdictions</h1>
      {!rows || !refs ? (
        <p role="alert">Jurisdictions are temporarily unavailable.</p>
      ) : (
        <>
          <Interactive
            rows={rows.filter((r) => r.code !== "TW" && r.code !== "EA")}
            names={names}
          />
          <Comparison
            places={Object.entries(names)
              .filter(([code]) => !code.startsWith("AE-"))
              .map(([code, name]) => ({ code, name }))}
          />
        </>
      )}
    </main>
  );
}
