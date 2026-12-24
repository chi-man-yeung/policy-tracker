import { test, expect, type Page } from "@playwright/test";
async function capture(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(await page.content()).not.toMatch(
    /Hidden profile|service_role|raw_payload|sb_publishable_|github\.com|users\.noreply/,
  );
  await expect(
    page.locator('a[href^="/admin"],meta[name="author"]'),
  ).toHaveCount(0);
  await page.screenshot({
    path: "test-results/" + name + "-" + test.info().project.name + ".png",
    fullPage: true,
  });
}
test("jurisdiction map, comparison controls, and draft exclusion", async ({
  page,
}, info) => {
  await page.goto("/jurisdictions");
  await expect(
    page.getByRole("heading", { name: "Jurisdictions", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Map legend" })).toBeVisible();
  await expect(page.locator(".framework-legend strong")).toHaveCount(6);
  await expect(page.getByLabel("First jurisdiction")).toBeVisible();
  await expect(page.getByLabel("Second jurisdiction")).toBeVisible();
  await expect(page.locator(".atlas a[href$='/TW']")).toHaveCount(0);
  for (const [code, status] of [
    ["TH", "developing"],
    ["ID", "developing"],
    ["BR", "active"],
  ]) {
    const area = page.locator(`.atlas a[href$="/${code}"]`);
    await expect(area.locator(`.status-${status}`)).toHaveCount(1);
    await area.focus();
    await expect(page.locator("aside")).toContainText(
      status === "active" ? "Framework in effect" : "Consultation / developing",
    );
    await expect(page.locator("aside")).not.toContainText("pending");
  }
  const hk = page.locator('.atlas a[href$="/HK"]').last();
  await hk.focus();
  await expect(page.locator("aside")).toContainText("Framework in effect");
  await expect(page.locator("aside")).toContainText(
    "[SAMPLE] Framework summary for HK",
  );
  await expect(page.locator(".framework-summary p")).toHaveCount(2);
  await expect(page.locator(".framework-facts")).toContainText(
    "[SAMPLE] Authority",
  );
  await expect(page.locator(".framework-facts")).toContainText(
    "[SAMPLE] Rules",
  );
  await expect(page.locator(".framework-facts")).toContainText(
    "[SAMPLE] Latest update",
  );
  const panelBox = await page.locator(".framework-map aside").boundingBox();
  const legendBox = await page.locator(".framework-key").boundingBox();
  expect(panelBox && legendBox).toBeTruthy();
  if (info.project.name === "desktop")
    expect(legendBox!.y).toBeLessThan(panelBox!.y + panelBox!.height);
  else
    expect(legendBox!.y).toBeGreaterThanOrEqual(panelBox!.y + panelBox!.height);
  await capture(page, "map-selected");
  if (info.project.name === "mobile") {
    await page.locator('.atlas a[href$="/US"]').first().tap();
    await expect(page.locator("aside")).toContainText(
      "[SAMPLE] Framework summary for US",
    );
    await expect(page.locator("aside a")).toHaveAttribute(
      "href",
      "/jurisdictions/US",
    );
    await capture(page, "map-tap");
  }
  await page.goto("/map");
  await expect(page).toHaveURL(/\/jurisdictions$/);
});
test("documentation deduplicates URLs, rejects unsafe links and filters", async ({
  page,
}) => {
  await page.goto("/documents");
  await expect(
    page.locator('a[href="https://example.invalid/document"]'),
  ).toHaveCount(1);
  await expect(page.locator('li a[href^="/policies/"]')).toHaveCount(17);
  await expect(page.getByText(/Unsafe|Credentials/)).toHaveCount(0);
  await capture(page, "documents");
  await page.locator("select[name=jurisdiction]").selectOption("EU");
  await page.getByRole("searchbox").fill("appendix");
  await expect(page.locator("li")).toHaveCount(1);
  await page.locator("select[name=jurisdiction]").selectOption("INTL");
  await expect(page.getByRole("status")).toContainText("No matching");
});

test("legacy comparison redirects and shareable matrix supports three jurisdictions", async ({
  page,
}, info) => {
  await page.goto("/compare?a=sample-0&b=sample-1");
  await expect(page).toHaveURL(/\/jurisdictions$/);
  await expect(
    page.locator('optgroup[label="United Arab Emirates"] [value="AE-ADGM"]'),
  ).toHaveCount(3);
  await expect(
    page.locator('optgroup[label="United Arab Emirates"] [value="AE-DIFC"]'),
  ).toHaveCount(3);
  await expect(
    page.locator('optgroup[label="United Arab Emirates"] [value="AE-DUB"]'),
  ).toHaveCount(3);
  await page.getByLabel("First jurisdiction").selectOption("AE-DIFC");
  await page.getByLabel("Second jurisdiction").selectOption("AE-ADGM");
  await page.getByRole("button", { name: "Compare", exact: true }).click();
  await expect(page).toHaveURL(/compare=AE-DIFC,AE-ADGM/);
  const matrix = page.getByRole("region", { name: "Jurisdiction comparison" });
  await expect(matrix.getByRole("columnheader")).toHaveCount(3);
  const frameworks = matrix.getByRole("row", { name: /^Primary frameworks/ });
  await expect(frameworks.getByRole("cell").first()).toHaveText("1");

  await expect(
    matrix.getByRole("row", { name: "DeFi-tagged documents" }),
  ).toContainText("1");
  await expect(
    matrix.getByRole("row", { name: /^\[SAMPLE\] Local entity required/ }),
  ).toContainText("No");
  await expect(
    matrix.getByRole("row", { name: "Open consultation deadlines" }),
  ).toContainText("Token custody guidance");
  await page.getByLabel("Third jurisdiction").selectOption("TH");
  await page.getByLabel("Show historical / superseded").check();
  await page.getByRole("button", { name: "Compare", exact: true }).click();
  await expect(page).toHaveURL(/compare=AE-DIFC,AE-ADGM,TH&history=1/);
  await page.reload();
  await expect(matrix.getByRole("columnheader")).toHaveCount(4);
  await expect(
    matrix.getByRole("row", { name: /^Framework summary/ }),
  ).toContainText("No published assessment");
  await expect(page.getByLabel("Show historical / superseded")).toBeChecked();
  await expect(frameworks.getByRole("cell").first()).toHaveText("2");

  await capture(page, "jurisdiction-comparison");
  await matrix.focus();
  await expect(matrix).toBeFocused();
  await page.keyboard.press("ArrowRight");
  if (info.project.name === "mobile")
    await expect
      .poll(() => matrix.evaluate((node) => node.scrollLeft))
      .toBeGreaterThan(0);
  await matrix
    .getByRole("row", { name: /DeFi-tagged documents/ })
    .getByRole("link", { name: "2", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Documents", exact: true }),
  ).toBeVisible();
  await expect(page.locator("select[name=scope_tags]")).toHaveValue("defi");
  await expect(page.getByRole("status")).toContainText("2 of");
  await expect(
    page.getByText("[SAMPLE] Historical disclosure review"),
  ).toBeVisible();
  await page.getByLabel("Show historical / superseded").uncheck();
  await expect(
    page.getByText("[SAMPLE] Historical disclosure review"),
  ).toHaveCount(0);
});
