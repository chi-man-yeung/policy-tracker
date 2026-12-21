import { test, expect, type Page } from "@playwright/test";
async function capture(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await expect(page.locator('a[href*="/admin"]')).toHaveCount(0);
  await page.screenshot({
    path: "test-results/" + name + "-" + test.info().project.name + ".png",
    fullPage: true,
  });
}
test("search, filter, order and page through published metadata", async ({
  page,
}) => {
  await page.goto("/policies");
  await expect(page.getByRole("status")).toContainText("1–10 of 17");
  await capture(page, "index");
  await page.getByText("Next", { exact: true }).click();
  await expect(page.getByRole("status")).toContainText("11–17");
  await page.locator("[name=sort]").selectOption("latest");
  await page.getByText("Apply filters").click();
  await expect(page.locator("li h2").first()).toContainText("Liquidity");
  await page.getByRole("searchbox").fill("group access");
  await page.locator("[name=jurisdiction]").selectOption("International");
  await page.locator("[name=topic]").selectOption("Stablecoins");
  await page.locator("select[name=status]").selectOption("in_force");
  await page.getByText("Apply filters").click();
  await expect(page.locator("li h2")).toHaveCount(1);
  await page.locator("[name=topic]").selectOption("DeFi");
  await page.getByText("Apply filters").click();
  await expect(page.getByRole("status")).toContainText("No policies match");
  await page.getByText("Reset").click();
  await expect(page.locator("li h2")).toHaveCount(10);
});
test("details, citations, keyboard comparison and missing records", async ({
  page,
}) => {
  await page.goto("/policies");
  await page.getByText("[SAMPLE] Access review").click();
  await expect(page.getByText(/Eligibility/)).toBeVisible();
  await expect(page.locator("ol time")).toHaveText([
    "1 Mar 2025",
    "1 Jan 2025",
  ]);
  await expect(page.locator(".sources a")).toHaveCount(1);
  await expect(page.locator(".sources a")).toHaveAttribute(
    "href",
    "https://example.invalid/document",
  );
  await capture(page, "detail");
  await page.getByText("Compare this policy").click();
  await page.getByLabel("Policy 2").selectOption("sample-1");
  await page.getByLabel("Policy 3").selectOption("sample-2");
  await page.getByRole("button", { name: "Compare" }).click();
  await expect(page.getByRole("columnheader")).toHaveCount(4);
  await expect(
    page.getByRole("rowheader", { name: "Lead authority" }),
  ).toBeVisible();
  await capture(page, "compare");
  const region = page.getByRole("region", { name: "Policy comparison" });
  await region.focus();
  await expect(region).toBeFocused();
  await page.keyboard.press("ArrowRight");
  if (test.info().project.name === "mobile")
    await expect
      .poll(() => region.evaluate((e) => e.scrollLeft))
      .toBeGreaterThan(0);
  await page.getByRole("link", { name: "[SAMPLE] Backing review" }).click();
  await expect(page.getByText("No published developments.")).toBeVisible();
  await expect(
    page.getByText("No public source links available."),
  ).toBeVisible();
  await page.goto("/compare?a=sample-1&b=sample-1");
  await expect(page.getByRole("table")).toHaveCount(0);
  expect((await page.goto("/policies/missing"))?.status()).toBe(404);
  await page.goto("http://127.0.0.1:3121/policies");
  await expect(page.locator("main [role=alert]")).toBeVisible();
  expect(await page.content()).not.toContain("fixture-private-detail");
});
