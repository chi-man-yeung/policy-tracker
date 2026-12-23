import { test, expect, type Page } from "@playwright/test";
async function login(page: Page, id: number) {
  await page.goto("/admin");
  await page.getByLabel("Email", { exact: true }).fill(id + "@example.invalid");
  await page.getByLabel("Password", { exact: true }).fill("fixture");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Review queue")).toHaveCount(0);
  if (id === 1) return;
  await page.getByLabel("Six-digit code").fill("123456");
  await page.getByRole("button", { name: "Verify" }).click();
  await expect(page.getByText("Review queue")).toBeVisible();
}
test("protected desk", async ({ page }, info) => {
  await page.goto("/admin?table=policies");
  await expect(page.getByText("Review queue")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
  await page.screenshot({
    path: "test-results/login-" + info.project.name + ".png",
    fullPage: true,
  });
});
test.describe("disposable editorial database", () => {
  test.skip(process.env.PT_LOCAL !== "1");
  test("failed preview keeps the mapping open and shows a safe alert", async ({
    page,
  }, info) => {
    await login(page, 2);
    const imports = page.locator("section").filter({
      has: page.getByRole("heading", { name: "Import policy documents" }),
    });
    const mode = imports.getByLabel("Import mode");
    await mode.selectOption("enrich");
    await imports.getByLabel("Research file").setInputFiles({
      name: "preview-timeout.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(
        "doc_id,jurisdiction,title_original,alternate_title,source_url,scope_tags,topics,primary_topic\n" +
          "fixture-preview-timeout,Fixture jurisdiction,[SAMPLE] Policy,[SAMPLE] Mapped policy,https://example.invalid/preview,stablecoins,licensing,licensing\n",
      ),
    });
    await imports.getByLabel("Optional classification JSON").setInputFiles({
      name: "empty.json",
      mimeType: "application/json",
      buffer: Buffer.alloc(0),
    });
    await imports.getByRole("button", { name: "Read columns" }).click();
    const preview = imports.getByRole("button", { name: "Validate and preview" });
    const aliases = imports.locator('textarea[name="aliases"]');
    const title = imports.getByRole("combobox", {
      name: "title_original",
      exact: true,
    });
    const alert = imports.getByRole("alert");
    await title.selectOption("alternate_title");
    await aliases.fill("{");
    await preview.click();
    await expect(alert).toHaveText(/Invalid value mapping JSON/);
    await expect(aliases).toHaveValue("{");

    const mapping = '{"jurisdiction:Fixture jurisdiction":"EU"}';
    await aliases.fill(mapping);
    const englishTitle = imports.getByRole("combobox", {
      name: "title_english",
      exact: true,
    });
    await englishTitle.selectOption("alternate_title");
    await preview.click();
    await expect(alert).toHaveText("Map each source column to only one field.");
    await englishTitle.selectOption("");

    await imports.getByText("Column mapping", { exact: true }).click();
    await expect(title).toBeHidden();
    await preview.click();
    await expect(alert).toBeVisible();
    await expect(alert).toHaveText(/The database request timed out/);
    await expect(title).toBeVisible();
    await expect(title).toHaveValue("alternate_title");
    await expect(aliases).toHaveValue(mapping);
    await expect(mode).toHaveValue("enrich");
    await expect(preview).toBeVisible();
    await expect(imports.getByRole("button", { name: "Read columns" })).toHaveCount(0);
    await expect(page.getByText("Internal database detail")).toHaveCount(0);
    await alert.scrollIntoViewIfNeeded();
    await page.screenshot({
      path: "test-results/import-alert-" + info.project.name + ".png",
    });
  });
  test("role and MFA gates", async ({ page }, info) => {
    await login(page, 1);
    await expect(page.getByText("Editorial access unavailable.")).toBeVisible();
    await page.context().clearCookies();
    await login(page, 3);
    await expect(page.getByText("Recent activity")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Framework review" }),
    ).toBeVisible();
    await page
      .getByLabel("Editor email")
      .fill((info.project.name === "desktop" ? 4 : 5) + "@example.invalid");
    await page.getByText("Send invitation").click();
    await expect(page.getByText("Invitation sent.")).toBeVisible();
    await page.goto("/admin?table=sources");
    await expect(
      page.getByText(/Primary source links inherit publication/),
    ).toBeVisible();
  });
  test("draft import, warm cache, withdrawal and safe undo", async ({
    page,
    request,
  }, info) => {
    // The release fixture adds 340 rows to the disposable editorial database.
    test.setTimeout(60000);
    await login(page, 2);
    await expect(page.getByText("Recent activity")).toHaveCount(0);
    await expect(
      page.getByRole("heading", { name: "Framework review" }),
    ).toHaveCount(0);
    await page.screenshot({
      path: "test-results/desk-" + info.project.name + ".png",
      fullPage: true,
    });
    const key = Date.now();
    const title = "[SAMPLE] " + key;
    const file = async (rows: string[]) => {
      await page.getByLabel("Research file").setInputFiles({
        name: key + ".csv",
        mimeType: "text/csv",
        buffer: Buffer.from(
          "jurisdiction,title_original,source_url,document_type,status,publication_date,topics\n" +
            rows.join("\n"),
        ),
      });
      await page.getByText("Read columns").click();
      await page.getByText("Validate and preview").click();
    };
    const row = `INTL,${title},https://example.invalid/${key},report,proposed,${new Date().toISOString().slice(0, 10)},defi`;
    await file([row, row, "unknown,,bad,invalid,bad,2024-02-30,unknown"]);
    await expect(page.getByText(/Row 3 .*Duplicate/)).toBeVisible();
    await expect(
      page.getByText(/Row 4 .*Map jurisdiction.*Invalid publication_date/),
    ).toBeVisible();
    const original = [
      row,
      row.replaceAll(String(key), key + "b"),
      row
        .replaceAll(String(key), key + "c")
        .replace(",defi", ",fixture-hidden"),
    ];
    await file(original);
    await page.getByText("Confirm draft import").click();
    await expect(page.getByText(/Created 3 drafts/)).toBeVisible();
    await file(original);
    await expect(page.getByText(/Row 2 .*Duplicate/)).toBeVisible();
    const home = async () => await (await request.get("/")).text();
    const count = async () =>
      await (
        await request.get(
          "http://127.0.0.1:" + process.env.PT_FIXTURE_PORT + "/reads",
        )
      ).text();
    expect(await home()).not.toContain(title);
    // Next may still be persisting the cache entry. Only retry the warm-up,
    // never the first anonymous read after either state change.
    const assertWarm = async (visible: boolean) => {
      await expect
        .poll(
          async () => {
            const before = await count();
            const html = await home();
            return (
              html.includes(title) === visible && (await count()) === before
            );
          },
          { timeout: 3000 },
        )
        .toBe(true);
    };
    const directory = async () =>
      await (await request.get("/policies?q=" + key)).text();
    expect(await directory()).not.toContain(title);
    await assertWarm(false);
    await page.goto("/admin?table=policies");
    const item = page
      .locator("details")
      .filter({
        has: page
          .locator("summary")
          .filter({ hasText: new RegExp(key + "([^bc0-9]|$)") }),
      })
      .first();
    await item.locator("summary").first().click();
    await item.getByText("Publish saved version").click();
    await expect(item.locator("summary").first()).toContainText("Published");
    expect(await home()).toContain(title);
    await item.locator("summary").first().click();
    const listing = await directory();
    expect(listing).toContain(title);
    const path = listing.match(/href="(\/policies\/[0-9a-f-]+)"/)?.[1];
    expect(path).toBeTruthy();
    const detailHtml = await (await request.get(path!)).text();
    expect(detailHtml).toContain(title);
    expect(detailHtml).toContain('href="https://example.invalid/' + key + '"');
    const matrix = "/compare?a=sample-0&b=" + path!.split("/").pop();
    expect(await (await request.get(matrix)).text()).toContain(title);
    const documents = async () =>
      await (await request.get("/documents")).text();
    expect(await documents()).toContain("https://example.invalid/" + key);
    await assertWarm(true);
    const editedTitle = title + " revised";
    await item.getByLabel("title", { exact: true }).fill(editedTitle);
    await item.getByRole("button", { name: "Save published changes" }).click();
    await expect(item.locator("summary").first()).toContainText(editedTitle);
    expect(await directory()).toContain(editedTitle);
    if ((await item.getAttribute("open")) === null)
      await item.locator("summary").first().click();
    await item.getByRole("button", { name: "Withdraw", exact: true }).click();
    await expect(item.locator("summary").first()).not.toContainText(
      "Published",
    );
    expect(await home()).not.toContain(title);
    expect(await directory()).not.toContain(title);
    expect((await request.get(path!)).status()).toBe(404);
    expect(await (await request.get(matrix)).text()).not.toContain(title);
    expect(await documents()).not.toContain("https://example.invalid/" + key);
    const edited = page
      .locator("section > details")
      .filter({ hasText: key + "c" })
      .first();
    await edited.locator("summary").first().click();
    await edited.getByText("Publish saved version").click();
    await expect(
      edited.getByText(/Publish the linked jurisdiction/),
    ).toBeVisible();
    await edited.getByLabel("title", { exact: true }).fill(title + " edited");
    await edited.getByText("Save draft").click();
    await expect(
      page.locator("summary").filter({ hasText: title + " edited" }),
    ).toBeVisible();
    await page.goto("/admin");
    await page.getByText(new RegExp(key + ".csv")).click();
    await page
      .getByText("Undo untouched drafts")
      .filter({ visible: true })
      .click();
    await expect(page.getByText("Removed 1. Preserved 2.")).toBeVisible();
  });
});

import { execFileSync } from "node:child_process";
test("Documents worksheet, formula rejection and explicit topic mapping", async ({
  page,
}) => {
  test.skip(process.env.PT_LOCAL !== "1");
  await login(page, 2);
  for (const args of [["formula"], []]) {
    await page.getByLabel("Research file").setInputFiles({
      name: "book.xlsx",
      mimeType:
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      buffer: execFileSync("python3", ["tests/e2e/workbook.py", ...args]),
    });
    await page.getByText("Read columns").click();
    if (args.length)
      await expect(page.getByText(/remove formulas/)).toBeVisible();
  }
  await page.getByText("Validate and preview").click();
  await expect(
    page.locator("summary").filter({ hasText: "Row 2" }),
  ).toContainText("[SAMPLE] Workbook — 日本 “政策” & ’ &#8212;");
  await expect(page.getByText(/Row 2 .*Map topic:Other/)).toBeVisible();
  await page.getByLabel(/Value mappings/).fill('{"topic:Other":"defi"}');
  await page.getByText("Validate and preview").click();
  await expect(page.getByText(/Row 2 .*Status research_only/)).toBeVisible();
  await expect(page.getByText("Confirm draft import")).toBeVisible();
});

test("research_only imports as a private draft and round-trips in the policy editor", async ({
  page,
  request,
}, info) => {
  test.skip(process.env.PT_LOCAL !== "1");
  await login(page, 2);
  const key = "research-" + info.project.name;
  const title = "[SAMPLE] " + key;
  const file = async (status: string) => {
    await page.getByLabel("Research file").setInputFiles({
      name: key + ".csv",
      mimeType: "text/csv",
      buffer: Buffer.from(
        "jurisdiction,title_original,source_url,document_type,status,publication_date\n" +
          `INTL,${title},https://example.invalid/${key},report,${status},2025-01-01`,
      ),
    });
    await page.getByText("Read columns").click();
    await page.getByText("Validate and preview").click();
  };
  await file("unknown_status");
  await expect(
    page.getByText(/Row 2 .*Map status:unknown_status/),
  ).toBeVisible();
  await expect(page.getByText("Confirm draft import")).toHaveCount(0);
  await file("research_only");
  await expect(
    page.getByText(/Row 2 .*Status research_only .*Ready/),
  ).toBeVisible();
  await page.getByText("Confirm draft import").click();
  await expect(page.getByText("Created 1 drafts.")).toBeVisible();
  await page.goto("/admin?table=policies");
  const row = page.locator("section > details").filter({ hasText: title });
  const openDraft = async () => {
    await expect(row.locator("summary").first()).not.toContainText("Published");
    await row.locator("summary").first().click();
  };
  await openDraft();
  const status = row.locator('select[name="status"]');
  await expect(status).toHaveValue("research_only");
  await status.selectOption("proposed");
  await status.selectOption({ label: "Research only" });
  await row.getByLabel("title", { exact: true }).fill(title + " edited");
  await row.getByText("Save draft").click();
  await expect(row.locator("summary").first()).toContainText(title + " edited");
  await page.reload();
  await openDraft();
  await expect(status).toHaveValue("research_only");
  expect(await (await request.get("/policies?q=" + key)).text()).not.toContain(
    title,
  );
});

test("admin previews and reverses a verified batch without releasing exclusions", async ({
  page,
  request,
}) => {
  test.skip(process.env.PT_LOCAL !== "1");
  test.setTimeout(60000);
  await login(page, 2);
  await expect(page.getByText("Preview verified batch")).toHaveCount(0);
  await page.context().clearCookies();
  await login(page, 3);
  const preview = page.getByText("Preview verified batch");
  const detail = async (n: number) =>
    (await request.get("/policies/release-" + n)).status();
  await preview.click();
  await expect(
    page.getByText("293 Verified · 47 Needs review excluded"),
  ).toBeVisible();
  await expect(page.getByText("research_only (293)")).toBeVisible();
  await expect(page.getByText("research_only (47)")).toBeVisible();
  await page.getByRole("region", { name: "Verified publication" }).screenshot({
    path: "test-results/release-" + test.info().project.name + ".png",
  });
  expect(await detail(1)).toBe(404);
  await page.getByText("Confirm publication of 293 Verified documents").click();
  await expect(
    page.getByText("Published 293 Verified documents."),
  ).toBeVisible();
  expect(await detail(1)).toBe(200);
  expect(await detail(294)).toBe(404);
  await preview.click();
  await page.getByText("Confirm withdrawal of 293 documents").click();
  await expect(page.getByText(/Returned 293 documents/)).toBeVisible();
  expect(await detail(1)).toBe(404);
});
