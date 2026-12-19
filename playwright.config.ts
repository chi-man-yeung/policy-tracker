import { defineConfig } from "@playwright/test";
const base = "http://127.0.0.1:";
export default defineConfig({
  testDir: "tests/e2e",
  workers: 1,
  use: {
    baseURL: base + 3120,
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 960 } } },
    {
      name: "mobile",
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
        "node tests/e2e/fixture.mjs " + (4120 + i) + (i ? " --error" : ""),
      url: base + (4120 + i) + "/ready",
    },
    {
      command: "npm start -- -H 127.0.0.1 -p " + (3120 + i),
      port: 3120 + i,
      env: {
        SUPABASE_SERVICE_ROLE_KEY:
          process.env.PT_LOCAL === "1" ? "fixture-only" : "",
        EDITOR_DATABASE_URL:
          process.env.PT_LOCAL === "1"
            ? `postgres://postgres:${encodeURIComponent(process.env.PT_PASSWORD ?? "")}@127.0.0.1:${Number(process.env.PT_PORT)}/postgres`
            : "",
        NEXT_PUBLIC_SUPABASE_URL: base + (4120 + i),
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "sb_publishable_local_test",
      },
    },
  ]),
});
