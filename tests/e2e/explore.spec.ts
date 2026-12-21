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
test("published profiles, search and draft exclusion", async ({ page }) => {
  test.skip(process.env.PT_LOCAL !== "1");
  await page.goto("/jurisdictions");
  await expect(page.getByRole("status")).toHaveText("7 jurisdictions");
  await capture(page, "jurisdictions");
  await page.getByRole("searchbox").fill("EU");
  await page.getByRole("combobox").selectOption("Europe");
  await page.getByRole("button").click();
  await expect(page.locator("li")).toHaveCount(1);
  await page.getByRole("link", { name: "European Union" }).click();
  await expect(page.locator(".results li")).toHaveCount(6);
  await capture(page, "profile");
  await page.getByText("Browse primary documents").click();
  await expect(page).toHaveURL(/jurisdiction=EU/);
  expect((await page.goto("/jurisdictions/UK"))?.status()).toBe(404);
  await page.goto("/jurisdictions/JP");
  await expect(page.getByText(/No published policies/)).toBeVisible();
  await page.goto("http://127.0.0.1:3121/jurisdictions");
  await expect(page.locator("main [role=alert]")).toBeVisible();
});
test("map links, markers and keyboard list", async ({ page }) => {
  test.skip(process.env.PT_LOCAL !== "1");
  await page.goto("/map");
  await expect(page.getByRole("status")).toContainText("5 of 5");
  await expect(page.locator(".atlas a")).toHaveCount(5);
  await expect(page.locator(".atlas a[href$='/HK'] g")).toHaveAttribute(
    "transform",
    /^translate\(882\.51 203\.04/,
  );
  await capture(page, "map");
  const link = page.locator(".atlas a[href$='/US']");
  await link.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/jurisdictions\/US$/);
  await page.goto("/map");
  await page.getByText("Skip to the list").click();
  await page.keyboard.press("Tab");
  await expect(page.locator("#coverage a").first()).toBeFocused();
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
  await page.getByText("Filters", { exact: true }).click();
  await page.locator("select[name=jurisdiction]").selectOption("EU");
  await page.getByRole("searchbox").fill("appendix");
  await expect(page.locator("li")).toHaveCount(1);
  await page.locator("select[name=jurisdiction]").selectOption("INTL");
  await expect(page.getByRole("status")).toContainText("No matching");
});
