import { subtitle } from "@/lib/site";
import Link from "next/link";
import { publishedPolicies } from "@/lib/queries";
import { Separator } from "@/components/ui/separator";

export const dynamic = "force-dynamic";
export default async function Home() {
  const rows = await publishedPolicies();
  return (
    <main id="content">
      <div className="intro">
        <div className="wrap">
          <h1>{subtitle}</h1>
          <p>
            Tracking policy, regulation and legislation across jurisdictions.
          </p>
        </div>
      </div>
      <section className="wrap" aria-labelledby="policies">
        <h2 id="policies">Published policies</h2>
        <Separator className="rule" />
        {rows === null ? (
          <p role="alert">
            Published policies are temporarily unavailable.{" "}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- retry requires a fresh document request */}
            <a href="/">Try again</a>
          </p>
        ) : rows.length === 0 ? (
          <p>No policies have been published yet.</p>
        ) : (
          <ul>
            {rows.map((row) => (
              <li key={row.slug}>
                <h3>
                  <Link
                    href={"/policies/" + encodeURIComponent(row.slug ?? "")}
                  >
                    {row.title}
                  </Link>
                </h3>
                <span>{row.jurisdiction_name}</span>
                <span className="status">
                  {row.status?.replaceAll("_", " ")}
                </span>
              </li>
            ))}
          </ul>
        )}
        <nav
          className="flex flex-wrap gap-x-6 gap-y-3 mt-6"
          aria-label="Explore"
        >
          <Link href="/policies">Browse all policies</Link>
          <Link href="/jurisdictions">Jurisdictions</Link>
          <Link href="/documents">Documents</Link>
          <Link href="/map">World map</Link>
        </nav>
      </section>
    </main>
  );
}
