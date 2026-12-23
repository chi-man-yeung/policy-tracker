import { readFile } from "node:fs/promises";
import { workbook } from "../src/app/admin/workbook.ts";
import { validateMasterRow } from "../src/lib/master-v4.mjs";
const [header, ...data] = await workbook(await readFile(process.argv[2]));
const rows = data.map((cells) =>
  Object.fromEntries(
    header.map((key, i) => [key, String(cells[i] ?? "").trim()]),
  ),
);
const invalid = {};
const ids = new Set();
const counts = {
  total: rows.length,
  columns: header.length,
  market_intelligence: 0,
  superseded: 0,
  needs_review: 0,
  missing_publication_date: 0,
  missing_publication_period_with_precision: 0,
  missing_effective_date: 0,
  missing_application_date: 0,
  missing_consultation_closing_date: 0,
  invalid_rows: 0,
  non_uae_aed: 0,
  application_before_publication: 0,
};
for (const row of rows) {
  const result = validateMasterRow(row);
  if (ids.has(row.doc_id)) result.errors.push("duplicate doc_id");
  ids.add(row.doc_id);
  counts.market_intelligence += Number(
    row.source_tier === "market_intelligence",
  );
  counts.superseded += Number(row.status === "superseded");
  counts.needs_review += Number(/^(true|1|yes)$/i.test(row.needs_review));
  for (const key of [
    "publication_date",
    "effective_date",
    "application_date",
    "consultation_closing_date",
  ])
    counts["missing_" + key] += Number(!row[key]);
  counts.non_uae_aed += Number(result.nonUaeAed);
  counts.application_before_publication += Number(
    result.warnings.includes("application precedes publication"),
  );
  counts.missing_publication_period_with_precision += Number(
    result.missingPublicationPeriod,
  );
  counts.invalid_rows += Number(result.errors.length > 0);
  for (const field of result.errors) invalid[field] = (invalid[field] ?? 0) + 1;
}
console.log(JSON.stringify({ ...counts, invalid }, null, 2));
if (counts.invalid_rows) process.exitCode = 1;
