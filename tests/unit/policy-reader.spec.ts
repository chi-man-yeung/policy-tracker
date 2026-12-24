import { expect, test } from "@playwright/test";
import { parseRequirements } from "../../src/lib/requirements";
import { primarySources } from "../../src/lib/primary-sources";

test("recognizes UAE fields and separates the trailing PTSR clause", () => {
  const text =
    "Territorial regime: DIFC. Reference currency: Single fiat; details follow. Regulated activity: Classification. Issuer incorporation: Not stated. Cross-regime recognition/non-objection: CBUAE registration/non-objection: not stated. Prohibitions: Additional prohibitions: not stated. Substantive requirements/findings: Revised definitions. Separate current onshore interface under PTSR (outside this document): Onshore context; further details.";
  const parsed = parseRequirements(text);
  expect(parsed.kind).toBe("structured");
  if (parsed.kind !== "structured")
    throw Error("Expected structured requirements");
  expect(parsed.fields).toHaveLength(7);
  expect(parsed.fields[1].value).toBe("Single fiat; details follow.");
  expect(parsed.fields[4].value).toBe(
    "CBUAE registration/non-objection: not stated.",
  );
  expect(parsed.fields[5].value).toBe("Additional prohibitions: not stated.");
  expect(parsed.callout).toEqual({
    label:
      "Separate current onshore interface under PTSR (outside this document)",
    value: "Onshore context; further details.",
  });
});

test("splits clauses outside parentheses and leaves short single sentences intact", () => {
  expect(
    parseRequirements(
      "Issuers report monthly (reserves; liabilities); custodians retain records.",
    ),
  ).toEqual({
    kind: "bullets",
    items: [
      "Issuers report monthly (reserves; liabilities)",
      "Custodians retain records.",
    ],
  });
  expect(parseRequirements("Custodians retain records.")).toEqual({
    kind: "paragraph",
    text: "Custodians retain records.",
  });
});

test("capitalizes split clauses while preserving acronyms and leading numbers", () => {
  expect(
    parseRequirements(
      "MAS clarifies the DTSP regime; providers serving overseas customers need a licence; 30 days to apply; “local services remain covered”; AED and DFSA stay uppercase.",
    ),
  ).toEqual({
    kind: "bullets",
    items: [
      "MAS clarifies the DTSP regime",
      "Providers serving overseas customers need a licence",
      "30 Days to apply",
      "“Local services remain covered”",
      "AED and DFSA stay uppercase.",
    ],
  });
});

test("splits long prose without breaking abbreviations or parenthetical sentences", () => {
  const first =
    "See U.S. Notice No. 14 (explanatory details. Do not split these), e.g. Examples on p. 12, i.e. Illustrations of issuance vs. Custody, and the other detailed explanations that supplement the publication.";
  const second =
    "The final sentence explains which records are addressed by the publication.";
  expect(parseRequirements(first + " " + second)).toEqual({
    kind: "bullets",
    items: [first, second],
  });
});

const source = (url: string) => ({
  url,
  title: "CP174 Part 2",
  published_on: "2026-12-01",
});

test("distinguishes CP174 news from its linked PDF and decodes the filename", () => {
  const items = primarySources([
    source(
      "https://www.dfsa.ae/news/dfsa-publishes-amendments-crypto-and-investment-token-definitions",
    ),
    source(
      "https://dfsaen.thomsonreuters.com/sites/default/files/net_file_store/Feedback_statement_on_CP174_part_2.pdf?x=1",
    ),
  ]);
  expect(items.map(({ badge, subtitle }) => [badge, subtitle])).toEqual([
    ["News / release", "www.dfsa.ae"],
    [
      "PDF",
      "dfsaen.thomsonreuters.com · Feedback statement on CP174 part 2.pdf",
    ],
  ]);
});

test("labels ASHX downloads and bilingual webpages independently", () => {
  const items = primarySources([
    source(
      "https://regulator.example/download.ashx?filename=Final%20rules.docx",
    ),
    source("https://regulator.example/eng/rules"),
    source("https://regulator.example/portal/rules"),
  ]);
  expect(items.map(({ badge, subtitle }) => [badge, subtitle])).toEqual([
    ["Document", "regulator.example · Final rules.docx"],
    ["Webpage", "regulator.example · English page"],
    ["Webpage", "regulator.example · Original page"],
  ]);
});

test("distinguishes downloads with the same handler and different document IDs", () => {
  const items = primarySources([
    source("https://regulator.example/download.ashx?id=first"),
    source("https://regulator.example/download.ashx?id=second"),
  ]);
  expect(items.map((item) => item.subtitle)).toEqual([
    "regulator.example · download.ashx · Link 1",
    "regulator.example · download.ashx · Link 2",
  ]);
});

test("deduplicates normalized URLs while preserving substantive query parameters", () => {
  const original =
    "https://Regulator.example/page/?b=2&utm_medium=link&a=1#summary";
  const items = primarySources([
    source(original),
    source("https://regulator.example/page?a=1&FBCLID=example&b=2"),
    source("https://regulator.example/page?a=2&b=2"),
    source("javascript:alert(1)"),
    source("https://user:password@regulator.example/page"),
  ]);
  expect(items).toHaveLength(2);
  expect(items[0].href).toBe(
    "https://regulator.example/page/?b=2&utm_medium=link&a=1#summary",
  );
  expect(items.map((item) => item.subtitle)).toEqual([
    "regulator.example · Primary link",
    "regulator.example · Additional link",
  ]);
});
