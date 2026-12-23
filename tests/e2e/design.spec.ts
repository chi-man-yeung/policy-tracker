import { test, expect } from "@playwright/test";
test("quiet navigation, published excerpts, filters and chronology", async ({
  page,
}, info) => {
  test.setTimeout(70000);
  async function shot(name: string) {
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await expect(page.locator("main")).not.toContainText("Hidden profile");
    await page.screenshot({
      path: "test-results/" + name + "-" + info.project.name + ".png",
      fullPage: true,
    });
  }
  await page.goto("/");
  await shot("home");
  await page.goto("/map");
  await page
    .locator(".coverage")
    .getByRole("link", { name: /United Arab Emirates/ })
    .click();
  await expect(page.locator(".regime")).toHaveCount(4);
  await expect(page.locator("#AE dl:not(.facts) dd")).toHaveText([
    "[SAMPLE] Example A addresses licensed AED tokens",
    "[SAMPLE] Example B addresses registered foreign tokens.",
  ]);
  await expect(page.locator("#AE-ADGM")).toContainText("Limited coverage");
  await shot("uae");
  await page.getByRole("link", { name: "ADGM", exact: true }).click();
  await expect
    .poll(() =>
      page
        .locator("#AE-ADGM")
        .evaluate(
          (e) =>
            e.getBoundingClientRect().top >=
            document.querySelector("header")!.getBoundingClientRect().bottom,
        ),
    )
    .toBe(true);
  await page.getByRole("link", { name: "Documents", exact: true }).click();
  await expect(page).toHaveURL(/\/documents$/);
  await expect(page.locator("main .filters")).toHaveCount(1);
  await expect(page.getByLabel("Year")).toBeHidden();
  await shot("documents-closed");
  await page.locator("summary").click();
  await expect(page.getByRole("combobox")).toHaveCount(5);
  await page
    .getByRole("combobox", { name: "Topic" })
    .selectOption("Stablecoins");
  await expect(page.getByRole("status")).toContainText("11 of 17");
  await shot("documents-open");
  await page.getByRole("combobox", { name: "Authority" }).selectOption("CBUAE");
  await expect(page.locator(".results li")).toHaveCount(2);
  await page.getByRole("button", { name: "Remove topic filter" }).click();
  await page.reload();
  await expect(page.locator(".results li")).toHaveCount(2);
  await page
    .getByText("[SAMPLE] Payment token framework", { exact: true })
    .click();
  await expect(page.locator("article h1")).toContainText("Payment token");
  await shot("document");
  await page
    .getByRole("navigation", { name: "Main" })
    .getByText("Timeline")
    .click();
  await page.getByRole("combobox", { name: "Jurisdiction" }).selectOption("AE");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByRole("status")).toContainText("3 policy events");
  await shot("timeline");
  await page.getByText("Market data", { exact: true }).click();
  await expect(page.locator("main")).toContainText("Coming later");
  await expect(page.locator("main li,main table")).toHaveCount(0);
});
