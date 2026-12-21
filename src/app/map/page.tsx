import { siteMetadata } from "@/lib/site";
import Link from "next/link";
import { profiles, profileLink, countLabel } from "@/lib/profiles";
import { label } from "@/lib/catalog";
import land from "./land.json";
import "../policies/policies.css";
import "./map.css";
export const dynamic = "force-dynamic";
export const metadata = siteMetadata("World map");
// Natural Earth 1:110m, equirectangular projection at three units per degree.
export default async function WorldMap() {
  const rows = await profiles();
  const regions = Object.entries(land);
  const links = rows?.map((p) => ({
    p,
    path: regions
      .filter(([id]) => p.map_ids?.includes(id))
      .map(([, path]) => path)
      .join(""),
    point:
      p.show_marker &&
      p.lat != null &&
      p.lng != null &&
      Math.abs(p.lat) <= 90 &&
      Math.abs(p.lng) <= 180
        ? { x: (180 + p.lng) * 3, y: (90 - p.lat) * 3 }
        : null,
  }));
  const mapped = links?.filter((x) => x.path || x.point) ?? [];
  const used = new Set(rows?.flatMap((p) => p.map_ids ?? []));
  return (
    <main id="content" className="wrap directory">
      <nav aria-label="Publication">
        <Link href="/">Home</Link> /{" "}
        <Link href="/jurisdictions">Jurisdictions</Link> /{" "}
        <Link href="/documents">Documents</Link>
      </nav>
      <h1>World map</h1>
      {!links ? (
        <p role="alert">Map coverage is temporarily unavailable.</p>
      ) : (
        <>
          <p>
            Select a highlighted area or marker to read its profile.{" "}
            <a href="#coverage">Skip to the list</a>
          </p>
          <div className="atlas">
            <svg
              viewBox="0 0 1080 540"
              role="group"
              aria-label="Published jurisdiction profiles"
            >
              <g aria-hidden="true" className="graticule">
                {[90, 180, 270, 360, 450].map((y) => (
                  <path d={"M0 " + y + "h1080"} key={y} />
                ))}
                {Array.from({ length: 11 }, (_, i) => (
                  <path key={i} d={"M" + (i + 1) * 90 + " 0v540"} />
                ))}
              </g>
              <g aria-hidden="true" className="context">
                {regions
                  .filter(([id]) => !used.has(id))
                  .map(([id, d]) => (
                    <path d={d} key={id} />
                  ))}
              </g>
              {mapped
                .sort((a, b) => Number(!!a.point) - Number(!!b.point))
                .map(({ p, path, point }) => (
                  <a
                    key={p.code}
                    href={profileLink(p)}
                    aria-label={p.name!}
                    tabIndex={0}
                  >
                    <title>
                      {[
                        p.name,
                        label(p.stance),
                        countLabel(p.policy_count),
                      ].join(" · ")}
                    </title>
                    {path && <path d={path} />}
                    {point && (
                      <g
                        transform={"translate(" + point.x + " " + point.y + ")"}
                      >
                        <circle r="14" fill="transparent" stroke="none" />
                        <circle r="7" stroke="white" strokeWidth="2" />
                        <text x="10" y="5">
                          {p.code}
                        </text>
                      </g>
                    )}
                  </a>
                ))}
            </svg>
          </div>
          <div className="result-line">
            <p role="status">
              {mapped.length} of {links.length} profiles mapped
            </p>
            <p className="legend">Published coverage</p>
          </div>
          <section id="coverage" tabIndex={-1}>
            <h2>Jurisdictions</h2>
            {!links.length ? (
              <p>No published profiles yet.</p>
            ) : (
              <ul>
                {links.map(({ p, path, point }) => (
                  <li key={p.code}>
                    <h3>
                      <Link href={profileLink(p)}>{p.name}</Link>
                    </h3>
                    <span>{label(p.stance)}</span>
                    <span>
                      {!path && !point ? "List only · " : ""}
                      {countLabel(p.policy_count)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </main>
  );
}
