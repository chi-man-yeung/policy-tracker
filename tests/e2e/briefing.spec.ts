import { test, expect } from "@playwright/test";
import { articles, inoreader } from "../../src/lib/json-feed";

test("external headlines use only safe item fields and full publication times", () => {
  const item = {
    title: "[SAMPLE] Headline",
    date_published: "2026-06-06T10:00:00+08:00",
    url: "https://example.invalid/article",
    content_html: "<p>Excerpt</p>",
  };
  const data = articles({
    title: "PRIVATE ACCOUNT",
    feed_url: "https://www.inoreader.com/private",
    items: [
      item,
      item,
      null,
      { ...item, url: "javascript:alert(1)" },
      { ...item, url: "https://www.inoreader.com/private" },
      { ...item, url: "https://name:password@example.invalid" },
      { ...item, url: "https://example.invalid/2", date_published: "2026-06" },
    ],
  });
  expect(data).toEqual([
    {
      headline: item.title,
      href: item.url,
      outlet: "example.invalid",
      published: "2026-06-06T02:00:00.000Z",
      excerpt: "Excerpt",
    },
  ]);
  expect(articles(null)).toEqual([]);
  expect(inoreader(new URL("https://www.inoreader.com.invalid/"))).toBe(false);
  expect(inoreader(new URL("https://www.inoreader.com/"))).toBe(true);
  const ten = articles({
    items: Array.from({ length: 12 }, (_, i) => ({
      ...item,
      content_html: null,
      url: item.url + i,
      date_published:
        "2026-06-" + String(i + 1).padStart(2, "0") + "T00:00:00Z",
    })),
  });
  expect(ten).toHaveLength(10);
  expect(ten[0]).toMatchObject({ href: item.url + "11", excerpt: "" });
});
test("briefing links, limited coverage and jurisdiction search", async ({
  page,
}, info) => {
  test.setTimeout(60000);
  await page.goto("/");
  await expect(page.locator("main .news")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Daily news" })).toBeVisible();
  await expect(page.locator(".attention>div")).toHaveCount(3);
  await expect(page.locator(".attention ul")).toHaveCount(3);
  await expect(page.locator(".attention>div").last().locator("li")).toHaveCount(
    5,
  );
  await expect(page.locator(".coverage")).toHaveCount(0);
  await page
    .getByText("View all future effective dates", { exact: false })
    .click();
  await expect(page.locator(".results li")).toHaveCount(1);
  await expect(page.locator(".results time")).toContainText("Effective");
  await page.goto("/documents?attention=consultation");
  await expect(page.locator(".results li")).toHaveCount(1);
  await expect(page.locator(".results li")).toContainText("In consultation");
  await page.goto("/jurisdictions/EU");
  await expect(page.locator(".facts")).toContainText("6");
  await page.screenshot({
    path: "test-results/rich-" + info.project.name + ".png",
    fullPage: true,
  });
  await page.getByRole("searchbox").fill("Backing");
  await expect(page.locator(".results li")).toHaveCount(1);
  await page.goto("/jurisdictions/EA");
  await expect(page).toHaveURL(/\/jurisdictions\/EU$/);
  await expect(
    page.getByRole("heading", { name: "European Union", exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: "test-results/thin-" + info.project.name + ".png",
    fullPage: true,
  });
});
