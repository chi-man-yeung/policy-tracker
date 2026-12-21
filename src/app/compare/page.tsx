import { Crumbs } from "../brief";
import { siteMetadata } from "@/lib/site";
import Link from "next/link";
import {
  catalog,
  dateLabel,
  label,
  param,
  type Params,
  type Policy,
} from "@/lib/catalog";
import "../policies/policies.css";
export const dynamic = "force-dynamic";
export const metadata = siteMetadata("Compare policies");
const fields: [string, (p: Policy) => string | null | undefined][] = [
  ["Jurisdiction", (p) => p.jurisdiction_name],
  ["Status", (p) => label(p.status)],
  ["Instrument", (p) => label(p.instrument_type)],
  ["Lead authority", (p) => p.lead_authority],
  ["Topics", (p) => p.topics?.map(label).join(", ")],
  ["Announced", (p) => dateLabel(p.announced_on)],
  ["Effective", (p) => dateLabel(p.effective_on)],
  ["Latest development", (p) => dateLabel(p.last_development_on)],
  ["Next milestone", (p) => p.next_milestone],
  ["Milestone date", (p) => dateLabel(p.next_milestone_on)],
];
export default async function Compare({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const params = await searchParams;
  const rows = await catalog();
  const options = (rows ?? []).sort((a, b) =>
    (a.title ?? "").localeCompare(b.title ?? "", "en"),
  );
  const keys = ["a", "b", "c"];
  const choices = keys.map((k) => param(params[k]));
  const chosen = [...new Set(choices.filter(Boolean))].flatMap((slug) =>
    options.filter((p) => p.slug === slug),
  );
  return (
    <main className="wrap directory" id="content">
      <Crumbs
        links={[["/documents", "Documents"]]}
        current="Compare policies"
      />
      <h1>Compare policies</h1>
      {rows === null ? (
        <p role="alert">Policies are temporarily unavailable.</p>
      ) : options.length < 2 ? (
        <p role="status">
          At least two published policies are needed to compare.
        </p>
      ) : (
        <>
          <p>
            Select two or three different policies to view their published
            details side by side.
          </p>
          <form action="/compare" key={JSON.stringify(choices)}>
            {keys.map((k, i) => (
              <label key={k}>
                Policy {i + 1}
                {i === 2 ? " (optional)" : ""}
                <select name={k} defaultValue={choices[i]} required={i < 2}>
                  <option value="">Choose a policy</option>
                  {options.map((p) => (
                    <option value={p.slug ?? ""} key={p.slug}>
                      {p.title} · {p.jurisdiction_name}
                    </option>
                  ))}
                </select>
              </label>
            ))}
            <button>Compare</button>
          </form>
          <div className="result-line">
            <p role="status">
              {chosen.length !== choices.filter(Boolean).length
                ? "Choose distinct, available policies. "
                : null}
              {chosen.length < 2
                ? "Select at least two policies."
                : "Comparing " + chosen.length + " policies."}
            </p>
            <Link href="/compare">Reset</Link>
          </div>
          {chosen.length >= 2 && (
            <>
              <p className="scroll-tip">
                Scroll the table horizontally to see all policies.
              </p>
              <div
                role="region"
                aria-label="Policy comparison"
                tabIndex={0}
                className="matrix"
              >
                <table>
                  <caption className="sr-only">
                    Published policy comparison
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Policy</th>
                      {chosen.map((p) => (
                        <th key={p.slug} scope="col">
                          <Link
                            href={
                              "/policies/" + encodeURIComponent(p.slug ?? "")
                            }
                          >
                            {p.title}
                          </Link>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {fields.map(([name, value]) => (
                      <tr key={name}>
                        <th scope="row">{name}</th>
                        {chosen.map((p) => (
                          <td key={p.slug}>{value(p) || "Not stated"}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}
    </main>
  );
}
