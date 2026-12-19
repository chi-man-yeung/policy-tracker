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
