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
test("details, citations and missing records", async ({ page }) => {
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
  await expect(page.getByText("Compare this policy")).toHaveCount(0);
  await page.goto("/policies/sample-1");
  await expect(page.getByText("No published developments.")).toBeVisible();
  await expect(
    page.getByText("No public source links available."),
  ).toBeVisible();
  expect((await page.goto("/policies/missing"))?.status()).toBe(404);
  await page.goto("http://127.0.0.1:3121/policies");
  await expect(page.locator("main [role=alert]")).toBeVisible();
  expect(await page.content()).not.toContain("fixture-private-detail");
});

test("UAE reader separates provenance, bullets, requirements and primary sources", async ({
  page,
}) => {
  await page.goto("/policies/uae-3");
  const summary = page.locator("section").filter({
    has: page.getByRole("heading", { name: "Summary", exact: true }),
  });
  const badge = summary.getByText("Metadata fallback", { exact: true });
  const prose = summary.getByText(
    "[SAMPLE] Summary of the token disclosure review.",
  );
  await expect(badge).toBeVisible();
  const badgeBox = (await badge.boundingBox())!;
  const proseBox = (await prose.boundingBox())!;
  expect(proseBox.y).toBeGreaterThan(badgeBox.y + badgeBox.height);
  await expect(prose).toHaveCSS("max-width", "none");
  await expect(summary.locator("ul")).toHaveCSS("max-width", "none");
  const byline = page.locator("h1 + .reader-byline");
  await expect(byline).toContainText("DFSA · 10 Jun 2025");
  await expect(byline.locator(".badge")).toHaveText("In force");
  await expect(page.locator(".reader-byline + .reader-context")).toHaveText(
    "Report · Disclosure",
  );
  const details = page.locator("details.reader-classification");
  await expect(details.locator("summary")).toHaveText(
    "Classification & document details",
  );
  await expect(details).toHaveJSProperty("open", false);
  await expect(details.locator("dl")).toBeHidden();
  await expect(summary.locator("ul")).toHaveCSS("list-style-type", "disc");
  for (const item of await summary.getByRole("listitem").all()) {
    await expect(item).toHaveCSS("display", "list-item");
    await expect(item).toHaveCSS("border-top-width", "0px");
    await expect(item).toHaveCSS("border-bottom-width", "0px");
  }
  await expect(page.locator("dl.reader-requirements dt")).toHaveCount(7);
  await expect(page.locator("dl.reader-requirements")).not.toContainText(
    "PTSR",
  );
  await expect(page.locator("aside").filter({ hasText: "PTSR" })).toContainText(
    "Example onshore context.",
  );
  const sources = page.locator(".sources");
  await expect(sources.getByRole("link")).toHaveCount(2);
  await expect(sources.getByText("News / release")).toBeVisible();
  await expect(sources.getByText("PDF", { exact: true })).toBeVisible();
  await expect(
    sources.getByText("files.example.invalid · Token disclosure review.pdf"),
  ).toBeVisible();
  for (const link of await sources.getByRole("link").all()) {
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
  }
  await expect(page.locator('a[href^="/compare"]')).toHaveCount(0);
  for (const heading of await page.locator("article section h2").all()) {
    const gap = await heading.evaluate((node) => {
      const headingRow = node.closest(".reader-section-heading") ?? node;
      const next = headingRow.nextElementSibling!;
      return (
        next.getBoundingClientRect().top -
        headingRow.getBoundingClientRect().bottom
      );
    });
    expect(gap).toBeGreaterThanOrEqual(16);
  }
  await capture(page, "uae-policy");
  await details.locator("summary").focus();
  await page.keyboard.press("Enter");
  await expect(details).toHaveJSProperty("open", true);
  await expect(details.locator("dl")).toContainText("Secondary topics");
  await expect(details.locator("dl")).toContainText("Single fiat");
});
