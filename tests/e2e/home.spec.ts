import { test, expect } from "@playwright/test";
test("published policies and coverage", async ({ page }, info) => {
  const external: string[] = [];
  page.on("request", (req) => {
    if (new URL(req.url()).hostname !== "127.0.0.1") external.push(req.url());
  });
  const res = await page.goto("/");
  expect(res?.headers()["x-robots-tag"]).toContain("noindex");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Policy oversight",
  );
  await expect(
    page.getByRole("link", {
      name: /Framework status and jurisdiction overview/,
    }),
  ).toBeVisible();
  const mark = page.locator("header .brand img");
  await expect(mark).toHaveAttribute("src", "/horizon.svg");
  await expect(mark).toHaveAttribute("alt", "");
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute(
    "href",
    "/horizon.svg",
  );
  await mark.evaluate((image: HTMLImageElement) => image.decode());
  await expect(mark).toHaveCSS(
    "width",
    info.project.name === "mobile" ? "21px" : "27px",
  );
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(external).toEqual([]);
  await page.screenshot({
    path: "test-results/" + info.project.name + ".png",
    fullPage: true,
  });
  await page.locator("header").screenshot({
    path: "test-results/header-" + info.project.name + ".png",
  });
  await page.keyboard.press("Tab");
  await expect(page.getByText("Skip to content")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#content$/);
});
test("failed read is distinct and retryable", async ({ page }) => {
  await page.goto("http://127.0.0.1:3121/");
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "temporarily unavailable",
  );
  await expect(
    page.getByText("No policies have been published yet."),
  ).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Try again" })).toHaveAttribute(
    "href",
    "/",
  );
  expect(await page.content()).not.toContain("fixture-private-detail");
});
