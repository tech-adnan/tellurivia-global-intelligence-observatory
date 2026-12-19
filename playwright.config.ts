import { defineConfig, devices } from "@playwright/test";

/**
 * E2E runs against the static export in `out/` (what Hostinger serves), not the dev server.
 * Set PLAYWRIGHT_CHROME to use a system Chrome when Playwright's browser download is unavailable.
 */
const executablePath = process.env.PLAYWRIGHT_CHROME || undefined;
const launchOptions = {
  executablePath,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
};

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  workers: process.env.CI ? 2 : 3,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL: "http://localhost:4173", trace: "retain-on-failure", reducedMotion: "reduce" },
  webServer: { command: "npx --yes serve@14 out -l 4173", url: "http://localhost:4173", reuseExistingServer: true, timeout: 60_000 },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 }, launchOptions } },
    { name: "mobile", use: { ...devices["Pixel 7"], launchOptions }, testMatch: /mobile|smoke/ },
  ],
});
