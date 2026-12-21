import { siteMetadata } from "@/lib/site";
import { documents } from "@/lib/public-records";
import { type Params, param } from "@/lib/catalog";
import { citation } from "@/lib/policy-detail";
import { filterKeys, indexDocument } from "@/lib/document-index";
import { Crumbs, Warning } from "../brief";
import Library from "./library";
import Link from "next/link";
export const metadata = siteMetadata("Documentation library");
export default async function Documents({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const params = await searchParams;
  const initial = Object.fromEntries(
    ["q", ...filterKeys].map((key) => [key, param(params[key])]),
  );
  const result = await documents();
  return (
    <main className="wrap brief" id="content">
      <Crumbs current="Documents" />
      <div className="line">
        <h1>Documents</h1>
        <Link href="/compare">Compare policies →</Link>
      </div>
      {!result ? (
        <p role="alert">Documents temporarily unavailable.</p>
      ) : (
        <>
          <Warning incomplete={result.incomplete} />
          <Library
            initial={initial}
            records={result.records.map((row) => {
              const sources =
                row.data?.sources.filter((s) => citation(s.url)) ?? [];
              return {
                ...indexDocument({
                  ...row,
                  data: row.data && { ...row.data, sources },
                }),
                original:
                  sources.find((s) => /\.pdf\b/i.test(s.url))?.url ??
                  sources[0]?.url,
              };
            })}
          />
        </>
      )}
      <Link href="/policies">Policy index and sorting →</Link>
    </main>
  );
}
