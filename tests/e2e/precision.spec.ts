import { test, expect } from "@playwright/test";
import { inspect } from "../../src/app/admin/importer";
import { publicationValue, dateLabel } from "../../src/lib/format";
import { publicationInput } from "../../src/app/admin/model";
test("periods survive import preview without inventing a day", async () => {
  const file = {
    headers: [
      "jurisdiction",
      "title_original",
      "source_url",
      "document_type",
      "status",
      "publication_date",
      "publication_date_precision",
    ],
    rows: [
      ["2025-02", "month"],
      ["2024", "year"],
      ["", "unknown"],
      ["2024-02-29", "day"],
      ["2025-02-01", "month"],
      ["2025-13", "month"],
      ["2025", "unknown"],
      ["2025-02-29", "day"],
      ["2024-09", ""],
    ].map(([date, precision], i) => [
      "JP",
      "Sample " + i,
      "https://example.invalid/" + i,
      "report",
      "research_only",
      date,
      precision,
    ]),
    excel: false,
    digest: "a".repeat(64),
    filename: "test.csv",
  };
  const check = (enabled: boolean) =>
    inspect(
      async <T>() =>
        ({
          precision_enabled: enabled,
          types: ["report"],
          statuses: ["research_only"],
          jurisdictions: [{ code: "JP", id: "1" }],
          authorities: [],
          topics: [],
        }) as T,
      file,
      {},
      {},
      "",
    );
  const result = await check(true);
  expect(result.outcomes.map((x) => x.errors.length)).toEqual([
    0, 0, 0, 0, 1, 1, 1, 1, 0,
  ]);
  expect(result.outcomes[0].r.publication_date).toBe("2025-02");
  expect(result.outcomes[8].r.publication_date_precision).toBe("month");
  expect((await check(false)).outcomes[0].errors.join()).toContain("0014");
  expect(publicationInput("2024", "year")?.precision).toBe("year");
  expect(publicationInput("2024-01-01", "year")).toBeNull();
  for (const [precision, period] of [
    ["month", "2025-02"],
    ["year", "2024"],
  ]) {
    const value = publicationValue({
      published_on: "2024-01-01",
      publication_date_precision: precision,
      publication_period: period,
    });
    expect(dateLabel(value)).toBe(period);
  }
  expect(
    publicationValue({
      published_on: "2024-01-01",
      publication_date_precision: "unknown",
    }),
  ).toBeNull();
});
test("detail and primary citation show only the recorded month", async ({
  page,
}) => {
  await page.goto("/policies/sample-5");
  await expect(page.locator(".sources time")).toHaveText("2025-01");
  await expect(page.locator(".sources time")).toHaveAttribute(
    "datetime",
    "2025-01",
  );
  await expect(page.locator("main")).not.toContainText("2025-01-01");
});
