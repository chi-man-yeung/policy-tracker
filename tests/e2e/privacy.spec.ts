import { test, expect } from "@playwright/test";
test("public response contains no internal fields or repository links", async ({
  page,
}) => {
  const response = await page.goto("/");
  expect(await response?.text()).not.toMatch(
    /github\.com|@users\.noreply|created_by|reviewed_by|raw_payload|sb_publishable_|service_role|openai_api_key/i,
  );
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/,
  );
  await expect(
    page.locator(
      'meta[name=author],meta[name=creator],meta[name=publisher],a[href^="/admin"]',
    ),
  ).toHaveCount(0);
});

test("consistent site and Open Graph titles across the site and desk", async ({
  page,
}) => {
  const name = "Stablecoin & DeFi Oversight";
  const subtitle = "Policy and market developments";
  for (const [path, section] of [
    ["/", ""],
    ["/policies", "Policy index"],
    ["/policies/sample-0", "Policy details"],
    ["/compare", "Compare policies"],
    ["/news", "Daily news"],
    ["/documents", "Documentation library"],
    ["/market-data", "Market data oversight"],
    ["/timeline", "Timeline"],
    ["/jurisdictions", "Jurisdictions"],
    ["/jurisdictions/EU", "Jurisdiction profile"],
    ["/admin", "Editorial desk"],
  ]) {
    await page.goto(path);
    const title = section ? section + " | " + name : name;
    await expect(page).toHaveTitle(title);
    await expect(page.getByRole("banner").locator(".brand")).toHaveText(name);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
      "content",
      title,
    );
    await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute(
      "content",
      name,
    );
    await expect(
      page.locator('meta[property="og:description"]'),
    ).toHaveAttribute("content", subtitle);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      subtitle,
    );
    await expect(
      page.locator(
        'meta[name=author],meta[name=creator],meta[name=publisher],meta[property="article:author"],a[href^="/admin"]',
      ),
    ).toHaveCount(0);
  }
});
