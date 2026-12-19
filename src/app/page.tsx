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
          <h1>Stablecoin and DeFi policy</h1>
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
        <Link href="/policies" className="inline-block mt-6">
          Browse all policies
        </Link>
        <Link className="inline-block ml-6 mt-6" href="/jurisdictions">
          Jurisdictions
        </Link>
        <Link className="inline-block ml-6 mt-6" href="/documents">
          Documents
        </Link>
        <Link className="inline-block ml-6 mt-6" href="/map">
          World map
        </Link>
      </section>
    </main>
  );
}
