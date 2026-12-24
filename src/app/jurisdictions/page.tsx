import { redirect } from "next/navigation";
import { siteMetadata } from "@/lib/site";
import { assessments } from "@/lib/framework-read";
import { catalog, jurisdictions, param, type Params } from "@/lib/catalog";
import { policyFeatures } from "@/lib/policy-features";
import { Crumbs } from "../brief";
import { Interactive } from "../map/interactive";
import { Comparison } from "./comparison";
import { regimeNames } from "@/lib/places";
import "../map/map.css";

export const dynamic = "force-dynamic";
export const metadata = siteMetadata("Jurisdictions");

export default async function Jurisdictions({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const [params, rows, refs] = await Promise.all([
    searchParams,
    assessments(),
    jurisdictions(),
  ]);
  const names = Object.fromEntries(
    (refs ?? []).map((r) => [r.code, regimeNames[r.code] ?? r.name]),
  );
  const history = param(params.history) === "1";
  const submitted = ["place1", "place2", "place3"].some(
    (key) => params[key] !== undefined,
  );
  const requested = submitted
    ? ["place1", "place2", "place3"].map((key) => param(params[key]))
    : param(params.compare).split(",");
  const selected = [
    ...new Set(requested.map((code) => code.trim().toUpperCase())),
  ]
    .filter((code) => Object.hasOwn(names, code))
    .slice(0, 3);
  if (submitted && refs) {
    const query = new URLSearchParams();
    if (selected.length) query.set("compare", selected.join(","));
    if (history) query.set("history", "1");
    // Commas keep shared jurisdiction codes readable.
    redirect(
      "/jurisdictions" +
        (query.size ? "?" + query.toString().replaceAll("%2C", ",") : "") +
        "#comparison",
    );
  }
  const documents = selected.length >= 2 ? await catalog() : [];
  const features =
    documents && selected.length >= 2
      ? await policyFeatures(
          documents.flatMap((row) =>
            row.id != null &&
            selected.includes(row.jurisdiction_code ?? "") &&
            (history || row.status !== "superseded")
              ? [row.id]
              : [],
          ),
        )
      : null;

  return (
    <main id="content" className="wrap brief">
      <Crumbs current="Jurisdictions" />
      <h1>Jurisdictions</h1>
      {rows ? (
        <Interactive
          rows={rows.filter((row) => Object.hasOwn(names, row.code))}
          names={names}
        />
      ) : (
        <p role="alert">Framework assessments are temporarily unavailable.</p>
      )}
      {refs ? (
        <Comparison
          places={Object.entries(names).map(([code, name]) => ({ code, name }))}
          selected={selected}
          history={history}
          assessments={rows}
          documents={documents}
          features={features}
        />
      ) : (
        <p role="alert">Jurisdictions are temporarily unavailable.</p>
      )}
    </main>
  );
}
