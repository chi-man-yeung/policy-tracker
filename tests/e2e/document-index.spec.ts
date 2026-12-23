import { test, expect } from "@playwright/test";
import {
  comingIntoEffect,
  attentionRows,
  summarize,
  relatedDocuments,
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

test("upcoming dates include all recorded future dates without a 90-day cutoff", () => {
  const future = { ...record, slug: "later", effective_on: "2026-03-31" };
  const results = comingIntoEffect(
    [
      future,
      record,
      { ...record, effective_on: "2025-12-31" },
      { ...future, effective_on: "2026-04-01" },
      { ...record, effective_on: "2026-03" },
    ],
    "2025-12-31",
  );
  expect(results.map((x) => x.slug)).toEqual(["sample-test", "later", "later"]);
});
test("related documents stay in the same regime and topic", () => {
  const match = { ...record, slug: "same" };
  const results = relatedDocuments(record, [
    record,
    match,
    { ...match, slug: "federal", jurisdiction_code: "AE" },
    { ...match, slug: "other", topics: ["defi"] },
  ]);
  expect(results).toEqual([match]);
});

test("attention uses only status and recorded days, never announcement or import order", () => {
  const open = {
    ...record,
    status: "in_consultation" as const,
    published: null,
    effective_on: null,
  };
  const partial = { ...record, published: "2025-09", effective_on: "2026-01" };
  const later = {
    ...record,
    published: "2025-09-30",
    status: "research_only" as const,
    effective_on: null,
  };
  const records = [open, partial, record, later];
  expect(attentionRows(records, "consultation", "2025-12-31")).toEqual([open]);
  expect(attentionRows(records, "recent", "2025-12-31")).toEqual([
    later,
    partial,
    record,
  ]);
  expect(attentionRows(records, "effective", "2025-12-31")).toEqual([record]);
  expect(summarize(records, "2025-12-31")).toMatchObject({
    count: 4,
    next: "2026-01-01",
    latest: "2025-09-30",
    authorities: ["FSRA"],
    statuses: [
      ["in_consultation", 1],
      ["in_force", 2],
      ["research_only", 1],
    ],
  });
  expect(summarize([], "2025-12-31")).toMatchObject({
    count: 0,
    next: null,
    latest: null,
    statuses: [],
  });
  expect(summarize(records, "2026-01-01").next).toBeNull();
});
test("Euro area documents appear under the European Union", () => {
  const row = {
    ...record,
    jurisdiction_code: "EA",
    jurisdiction_name: "Euro area",
  };
  const indexed = indexDocument(row);
  expect(jurisdictionGroup("EA")).toBe("EU");
  expect(indexed.jurisdiction).toBe("EU");
  expect(indexed.place).toBe("European Union");
  expect(matchesDocument(indexed, { jurisdiction: "EU" })).toBe(true);
  expect(policyEvents([row])[0].jurisdiction).toBe("European Union");
});
