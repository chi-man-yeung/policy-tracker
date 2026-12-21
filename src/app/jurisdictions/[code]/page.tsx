import { siteMetadata } from "@/lib/site";
import Link from "next/link";
import { notFound } from "next/navigation";
import { profiles } from "@/lib/profiles";
import { catalog, label, dateLabel } from "@/lib/catalog";
import "../../policies/policies.css";
export const dynamic = "force-dynamic";
export const metadata = siteMetadata("Jurisdiction profile");
export default async function ProfilePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const rows = await profiles();
  const p = rows?.find((row) => row.code === code);
  if (rows && !p) notFound();
  const policies = p
    ? (await catalog())?.filter((row) => row.jurisdiction_code === p.code)
    : null;
  return (
    <main id="content" className="wrap directory">
      <nav aria-label="Publication">
        <Link href="/">Home</Link> /{" "}
        <Link href="/jurisdictions">Jurisdictions</Link>
      </nav>
      {!p ? (
        <>
          <h1>Jurisdiction profile</h1>
          <p role="alert">Profiles are temporarily unavailable.</p>
        </>
      ) : (
        <>
          <p className="where">
            {[p.region, p.subregion].filter(Boolean).join(" · ")}
          </p>
          <h1>{p.name}</h1>
          <p>{p.headline || "No public overview available."}</p>
          <dl>
            <div>
              <dt>Regulatory stance</dt>
              <dd>{label(p.stance)}</dd>
            </div>
            <div>
              <dt>Last reviewed</dt>
              <dd>{dateLabel(p.last_reviewed_on)}</dd>
            </div>
            <div>
              <dt>Lead policy</dt>
              <dd>
                {p.policy_slug && p.policy_title ? (
                  <Link href={"/policies/" + encodeURIComponent(p.policy_slug)}>
                    {p.policy_title}
                  </Link>
                ) : (
                  "Not stated"
                )}
              </dd>
            </div>
          </dl>
          <section>
            <h2>Published policies</h2>
            <Link
              href={{ pathname: "/documents", query: { jurisdiction: p.code } }}
            >
              Browse primary documents
            </Link>
            {!policies ? (
              <p role="alert">Policies are temporarily unavailable.</p>
            ) : policies.length ? (
              <ul>
                {policies.map((row) => (
                  <li key={row.slug}>
                    <h3>
                      <Link href={"/policies/" + encodeURIComponent(row.slug!)}>
                        {row.title}
                      </Link>
                    </h3>
                    <span className="status">{label(row.status)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p>No published policies for this jurisdiction.</p>
            )}
          </section>
        </>
      )}
    </main>
  );
}
