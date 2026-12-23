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
