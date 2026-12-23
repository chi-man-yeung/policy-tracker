import { siteMetadata } from "@/lib/site";
import { documents, libraryRow } from "@/lib/public-records";
import { type Params, param } from "@/lib/catalog";

import {
  filterKeys,
  attentionRows,
  attentionGroups,
  type Attention,
} from "@/lib/document-index";
import { Crumbs, Warning } from "../brief";
import Library from "./library";
import Link from "next/link";
export const dynamic = "force-dynamic";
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
  const key = param(params.attention);
  const attention = Object.hasOwn(attentionGroups, key)
    ? (key as Attention)
    : undefined;
  const records = result?.records ?? [];
  const list = attention
    ? attentionRows(records, attention, new Date().toISOString().slice(0, 10))
    : records;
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
          {attention && (
            <p>
              {attentionGroups[attention]} ·{" "}
              <Link href="/documents">All documents</Link>
            </p>
          )}
          <Library
            key={JSON.stringify([initial, attention])}
            initial={initial}
            attention={attention}
            records={list.map(libraryRow)}
          />
        </>
      )}
      <Link href="/policies">Policy index and sorting →</Link>
    </main>
  );
}
