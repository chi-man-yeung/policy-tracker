import { siteMetadata } from "@/lib/site";
import Link from "next/link";
import { profiles, profileLink, countLabel } from "@/lib/profiles";
import { label, param, type Params } from "@/lib/catalog";
import "../policies/policies.css";
export const dynamic = "force-dynamic";
export const metadata = siteMetadata("Jurisdictions");
export default async function Jurisdictions({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const rows = await profiles();
  const params = await searchParams;
  const q = param(params.q),
    region = param(params.region);
  const regions = [
    ...new Set(rows?.map((p) => p.region).filter(Boolean)),
  ].sort();
  const matches = rows?.filter(
    (p) =>
      (!region || p.region === region) &&
      [p.name, p.code, p.subregion]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  return (
    <main className="wrap directory" id="content">
      <nav aria-label="Publication">
        <Link href="/">Home</Link> <Link href="/policies">Policy index</Link>
        <Link href="/documents">Documents</Link>
        <Link href="/map">World map</Link>
      </nav>
      <h1>Jurisdictions</h1>
      <p>
        Explore published regulatory profiles and the policies tracked in each
        jurisdiction.
      </p>
      {!matches ? (
        <p role="alert">Profiles are temporarily unavailable.</p>
      ) : (
        <>
          <form
            role="search"
            action="/jurisdictions"
            key={JSON.stringify([q, region])}
          >
            <label className="search-field">
              Search jurisdictions
              <input
                name="q"
                type="search"
                placeholder="Name, code or subregion…"
                maxLength={120}
                defaultValue={q}
              />
            </label>
            <label>
              Region
              <select name="region" defaultValue={region}>
                <option value="">All regions</option>
                {regions.map((r) => (
                  <option key={r} value={r!}>
                    {r}
                  </option>
                ))}
              </select>
            </label>
            <button>Apply filters</button>
          </form>
          <div className="result-line">
            <p role="status">
              {matches.length
                ? matches.length +
                  (matches.length === 1 ? " profile" : " profiles")
                : rows?.length
                  ? "No matching profiles."
                  : "No published profiles yet."}
            </p>
            <Link href="/jurisdictions">Reset</Link>
          </div>
          <ul>
            {matches.map((p) => (
              <li key={p.code}>
                <div>
                  <p className="where">
                    {[p.region, p.subregion].filter(Boolean).join(" · ")}
                  </p>
                  <h2>
                    <Link href={profileLink(p)}>{p.name}</Link>
                  </h2>
                  <p>{p.headline || label(p.stance)}</p>
                </div>
                <span className="status">{countLabel(p.policy_count)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
