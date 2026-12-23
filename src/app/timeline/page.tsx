import Link from "next/link";
import { siteMetadata } from "@/lib/site";
import { documents } from "@/lib/public-records";
import { type Params, param } from "@/lib/catalog";
import { choices } from "@/lib/places";
import { policyEvents } from "@/lib/document-index";
import { Crumbs, EventList, Warning } from "../brief";
export const metadata = siteMetadata("Timeline");
export default async function Timeline({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const params = await searchParams;
  const code = param(params.jurisdiction);
  const result = await documents();
  const rows = result?.records ?? [];
  const events = policyEvents(
    rows.filter(
      (r) =>
        !code ||
        r.jurisdiction_code === code ||
        (code === "EU" && r.jurisdiction_code === "EA"),
    ),
  );
  const page = Math.min(
    Math.ceil(events.length / 30) || 1,
    Math.max(1, parseInt(param(params.page)) || 1),
  );
  const today = new Date().toISOString().slice(0, 10);
  const slice = events.slice((page - 1) * 30, page * 30);
  const url = (n: number) => ({
    pathname: "/timeline",
    query: { jurisdiction: code, page: n },
  });
  return (
    <main className="wrap brief narrow" id="content">
      <Crumbs current="Timeline" />
      <h1>Timeline</h1>
      {!result ? (
        <p role="alert">Timeline temporarily unavailable.</p>
      ) : (
        <>
          <Warning incomplete={result.incomplete} />
          <form className="controls" key={code}>
            <label>
              Jurisdiction
              <select name="jurisdiction" defaultValue={code}>
                <option value="">All jurisdictions</option>
                {choices(rows).map(([value, name]) => (
                  <option key={value} value={value}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <button>Apply</button>
          </form>
          <p role="status">
            {events.length
              ? events.length +
                (events.length === 1 ? " policy event" : " policy events") +
                " · Newest first"
              : "No dated policy events."}
          </p>
          {[true, false].map((future) => {
            const timeline = slice.filter((e) => e.date > today === future);
            return timeline.length ? (
              <section key={String(future)}>
                <h2>{future ? "Upcoming dates" : "Past and present"}</h2>
                <EventList events={timeline} />
              </section>
            ) : null;
          })}
          <div className="line">
            {page > 1 && <Link href={url(page - 1)}>← Newer events</Link>}
            {page * 30 < events.length && (
              <Link href={url(page + 1)}>Older events →</Link>
            )}
          </div>
        </>
      )}
    </main>
  );
}
