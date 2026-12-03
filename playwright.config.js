import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e", // our E2E tests live in e2e/
  timeout: 30_000, // 30 s per test
  retries: 0,
  use: {
    // No browser needed here: Playwright drives Electron directly
  },
  reporter: [["html", { open: "never" }]],
});
