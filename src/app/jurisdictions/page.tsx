import { siteMetadata } from "@/lib/site";
import Link from "next/link";
import { profiles } from "@/lib/profiles";
import { places, placeOrder } from "@/lib/places";
import { Crumbs } from "../brief";
import { jurisdictions, catalog, param, type Params } from "@/lib/catalog";
import "../policies/policies.css";
export const dynamic = "force-dynamic";
export const metadata = siteMetadata("Jurisdictions");
export default async function Jurisdictions({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const [published, policies, refs] = await Promise.all([
    profiles(),
    catalog(),
    jurisdictions(),
  ]);
  const groups = places(policies ?? []);
  for (const p of refs ?? [])
    if (!groups.some((g) => g.code === p.code) && !p.code!.startsWith("AE-"))
      groups.push({ code: p.code!, name: p.name!, count: 0 });
  const rows =
    policies && published && refs
      ? groups
          .sort(placeOrder)
          .map((g) => ({ ...published.find((p) => p.code === g.code), ...g }))
      : null;
  const params = await searchParams;
  const q = param(params.q),
    region = param(params.region);
  const regions = [
    ...new Set(rows?.map((p) => p.region).filter(Boolean)),
  ].sort();
  const matches = rows?.filter(
    (p) =>
      (!region || p.region === region) &&
      [
        p.name,
        p.code,
        p.subregion,
        p.code === "EA" ? "European Union EU" : "",
        p.code === "AE" ? "UAE ADGM DIFC Dubai Federal Abu Dhabi" : "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  return (
    <main className="wrap directory" id="content">
      <Crumbs current="Jurisdictions" />
      <h1>Jurisdictions</h1>
      <p>
        Browse documents and timelines by jurisdiction or group.{" "}
        <Link href="/map">World map</Link>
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
            {regions.length > 0 && (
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
            )}
            <button>Apply filters</button>
          </form>
          <div className="result-line">
            <p role="status">
              {matches.length
                ? matches.length +
                  (matches.length === 1 ? " jurisdiction" : " jurisdictions")
                : rows?.length
                  ? "No matching profiles."
                  : "No published profiles yet."}
            </p>
            <Link href="/jurisdictions">Reset</Link>
          </div>
          <ul>
            {matches.map((p) => (
              <li key={p.code} className={p.code === "EA" ? "nested" : ""}>
                <div>
                  <p className="where">
                    {[p.region, p.subregion].filter(Boolean).join(" · ")}
                  </p>
                  <h2>
                    <Link href={"/jurisdictions/" + encodeURIComponent(p.code)}>
                      {p.name}
                    </Link>
                  </h2>
                  <p>
                    {p.code === "AE"
                      ? "Federal UAE · ADGM · DIFC · Dubai excluding DIFC"
                      : p.headline}
                  </p>
                </div>
                <span className="status">
                  {p.count + (p.count === 1 ? " document" : " documents")}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
