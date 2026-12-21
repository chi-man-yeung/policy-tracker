import { test, expect } from "@playwright/test";
import {
  indexDocument,
  matchesDocument,
  policyEvents,
  jurisdictionGroup,
} from "../../src/lib/document-index";
import type { DocumentRecord } from "../../src/lib/public-records";
const record: DocumentRecord = {
  slug: "sample-test",
  title: "[SAMPLE] Instruments",
  short_title: null,
  jurisdiction_name: "UAE — ADGM",
  jurisdiction_code: "AE-ADGM",
  lead_authority: "FSRA",
  topics: ["stablecoins"],
  status: "in_force",
  instrument_type: "report",
  published: "2025-03-03",
  announced_on: "2025-03-03",
  effective_on: "2026-01-01",
  last_development_on: "2025-04-01",
  next_milestone: null,
  next_milestone_on: null,
  data: {
    summary: "[SAMPLE] Dirham",
    key_provisions: "[SAMPLE] Reserves",
    sources: [],
    developments: [
      { occurred_on: "2025-04-01", title: "[SAMPLE] Amendment", summary: null },
    ],
  },
};
test("search and facets distinguish a UAE regime from federal coverage", () => {
  const entry = indexDocument(record);
  expect(jurisdictionGroup(entry.jurisdiction)).toBe("AE");
  expect(
    matchesDocument(entry, {
      q: "fsra reserves DiRhAm",
      jurisdiction: "AE-ADGM",
      authority: "FSRA",
      topic: "stablecoins",
      status: "in_force",
      year: "2025",
    }),
  ).toBe(true);
  for (const filters of [
    { jurisdiction: "AE" },
    { authority: "DFSA" },
    { topic: "defi" },
    { status: "proposed" },
    { year: "2026" },
    { q: "unmatched" },
  ])
    expect(matchesDocument(entry, filters)).toBe(false);
});
test("events retain dates and order without double counting same-day announcements", () => {
  expect(policyEvents([record]).map((e) => [e.date, e.kind])).toEqual([
    ["2026-01-01", "Effective date"],
    ["2025-04-01", "Development"],
    ["2025-03-03", "Publication"],
  ]);
  expect(
    policyEvents([{ ...record, published: null, data: undefined }]).map(
      (e) => e.kind,
    ),
  ).toEqual(["Effective date", "Announcement"]);
});
