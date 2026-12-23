import { test, expect } from "@playwright/test";
import { proposal } from "../../src/lib/framework-monitor";
test("weekly proposals must cite actual search results on approved hosts", () => {
  const current = {
    status: "active" as const,
    code: "HK",
    verified_on: "2026-01-01",
    id: 1,
    instruments: "[SAMPLE]",
    summary: "[SAMPLE]",
    effective: "2026",
    regulator: "[SAMPLE]",
    development: "[SAMPLE]",
    sources: ["https://example.invalid/a"],
  };
  const url = "https://example.invalid/b";
  const run = (link: string, changed = true) =>
    proposal(current, [
      {
        type: "web_search_call",
        action: { sources: [{ url }, { url: "https://other.invalid/b" }] },
      },
      {
        type: "message",
        content: [
          {
            type: "output_text",
            text: JSON.stringify({
              ...current,
              changed,
              status: "developing",
              sources: [link],
            }),
          },
        ],
      },
    ]);
  expect(run(url)?.status).toBe("developing");
  expect(run(url, false)).toBeNull();
  for (const link of [
    "https://example.invalid/c",
    "https://other.invalid/b",
    "javascript:x",
  ])
    expect(() => run(link)).toThrow();
});
test("unauthenticated requests cannot trigger a paid run", async ({
  request,
}) => {
  expect((await request.get("/api/framework-check")).status()).toBe(401);
});
