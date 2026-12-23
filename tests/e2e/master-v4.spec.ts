import { test, expect } from "@playwright/test";
import contract from "../../src/lib/policy-contract.json";
import { validateMasterRow } from "../../src/lib/master-v4.mjs";
import { currentDocument } from "../../src/lib/document-index";

test("the workbook contract validates axes, dates and market report rules", () => {
  expect(contract.contract_version).toBe("2.0.1");
  const row = {
    doc_id: "fixture-1",
    title_english: "[SAMPLE] Policy document",
    jurisdiction: "EU",
    source_url: "https://example.org/policy",
    scope_tags: contract.enums.scope_tags[0],
    topics: contract.enums.topics.slice(0, 2).join("; "),
    primary_topic: contract.enums.topics[0],
    publication_date: "2024-07-05",
    application_date: "2024-06-30",
  };
  expect(validateMasterRow(row)).toEqual({
    errors: [],
    warnings: ["application precedes publication"],
    nonUaeAed: false,
  });
  expect(
    validateMasterRow({
      ...row,
      source_tier: "market_intelligence",
      reference_currency: "aed_referenced",
    }).errors,
  ).toEqual(
    expect.arrayContaining([
      "market_intelligence",
      "reference_currency outside UAE",
    ]),
  );
  expect(
    validateMasterRow({ ...row, scope_tags: "invented_tag" }).errors,
  ).toContain("scope_tags");
});

test("public current-document counts exclude history and market reports", () => {
  expect(currentDocument({ status: "in_force" })).toBe(true);
  expect(currentDocument({ status: "superseded" })).toBe(false);
  expect(
    currentDocument({
      status: "research_only",
      source_tier: "market_intelligence",
    }),
  ).toBe(false);
});
