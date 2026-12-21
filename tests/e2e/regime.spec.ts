import { expect, test } from "@playwright/test";
import { inspect, read } from "../../src/app/admin/importer";

test("only a provenance bank may resolve outside the document jurisdiction", async () => {
  const jurisdictions = ["AE", "ADGM", "DIFC", "DUB", "EU", "EA"].map(
    (code) => ({ id: code, code }),
  );
  const authorities = [
    ["AE", "CBUAE"],
    ["ADGM", "FSRA"],
    ["DIFC", "DFSA"],
    ["DUB", "VARA"],
    ["EA", "ECB"],
    ["EU", "EBA"],
  ].map(([jurisdiction_id, short_name]) => ({
    id: short_name,
    jurisdiction_id,
    short_name,
  }));
  const rows = [
    "ADGM,FSRA,Federal bank",
    "DIFC,DFSA,Federal bank",
    "DUB,VARA,Federal bank",
    "AE,,Federal bank",
    "EU,EBA,ECB",
    "EA,,ECB",
    "ADGM,,Federal bank",
    "DIFC,FSRA,Federal bank",
    "DUB,VARA,Unknown",
  ];
  const file = await read(
    new File(
      [
        [
          "jurisdiction,authority_if_different,central_bank,title_original,source_url,document_type,status",
          ...rows.map(
            (row, i) =>
              row +
              ",[SAMPLE] " +
              i +
              ",https://example.invalid/" +
              i +
              ",report,research_only",
          ),
        ].join("\n"),
      ],
      "test.csv",
    ),
  );
  const preview = async (aliases: Record<string, string>) =>
    (
      await inspect(
        async <T>(op: string) => {
          expect(op).toBe("catalog");
          return {
            jurisdictions,
            authorities,
            topics: [],
            types: ["report"],
            statuses: ["research_only"],
          } as T;
        },
        file,
        {},
        aliases,
        "",
      )
    ).outcomes;
  const basic = { "authority:Federal bank": "CBUAE" };
  expect((await preview(basic))[0].errors).toContain(
    "Map authority:Federal bank",
  );
  const result = await preview({
    ...basic,
    "bank_jurisdiction:Federal bank": "AE",
    "bank_jurisdiction:ECB": "EA",
  });
  expect(
    result.slice(0, 6).map((x) => [x.jurisdiction, x.authority, x.errors]),
  ).toEqual([
    ["ADGM", "FSRA", []],
    ["DIFC", "DFSA", []],
    ["DUB", "VARA", []],
    ["AE", "CBUAE", []],
    ["EU", "EBA", []],
    ["EA", "ECB", []],
  ]);
  expect(result[0].raw.central_bank).toBe("Federal bank");
  expect(result.slice(6).map((x) => x.errors)).toEqual([
    ["Map authority:Federal bank"],
    ["Map authority:FSRA"],
    ["Map authority:Unknown"],
  ]);
});
