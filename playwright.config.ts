import { defineConfig } from "@playwright/test";
const base = "http://127.0.0.1:";
// A fresh origin isolates tagged Next.js reads from previous fixture runs.
// Workers inherit the runner's port, including the warm-cache counter probe.
process.env.PT_FIXTURE_PORT ??= String(
  16000 + Math.floor(Math.random() * 12000) * 2,
);
const fixturePort = Number(process.env.PT_FIXTURE_PORT);
export default defineConfig({
  testDir: "tests",
  workers: 1,
  use: {
    baseURL: base + 3120,
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  projects: [
    { name: "unit", testMatch: "unit/**/*.spec.ts" },
    {
      name: "desktop",
      testMatch: "e2e/**/*.spec.ts",
      use: { viewport: { width: 1440, height: 960 } },
    },
    {
      name: "mobile",
      testMatch: "e2e/**/*.spec.ts",
      use: {
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: [0, 1].flatMap((i) => [
    {
      command:
        "node tests/e2e/fixture.mjs " +
        (fixturePort + i) +
        (i ? " --error" : ""),
      url: base + (fixturePort + i) + "/ready",
    },
    {
      command: "npm start -- -H 127.0.0.1 -p " + (3120 + i),
      port: 3120 + i,
      env: {
        PGRST_JWT_SECRET: "",
        INOREADER_FEED_URL: "",
        SUPABASE_SERVICE_ROLE_KEY:
          process.env.PT_LOCAL === "1" ? "fixture-only" : "",
        NEXT_PUBLIC_SUPABASE_URL: base + (fixturePort + i),
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "sb_publishable_local_test",
      },
    },
  ]),
});
