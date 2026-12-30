import { defineConfig } from "@playwright/test";

// Separate worktrees can run at the same time with their own port and output directory.
const port = Number(process.env.PLAYWRIGHT_PORT ?? 6168);
const baseURL = "http://127.0.0.1:" + port;
export default defineConfig({
  testDir: "tests/browser",
  outputDir: process.env.PLAYWRIGHT_OUTPUT ?? "test-results",
  reporter: "list",
  workers: 3,
  timeout: 25000,
  use: {
    baseURL,
    viewport: { width: 1000, height: 800 },
    reducedMotion: "reduce",
    locale: "en-US",
    timezoneId: "UTC",
    trace: "retain-on-failure",
  },
  webServer: {
    cwd: "apps/storybook",
    // Vite allows one preview per project. Runs with their own port only read the build, so they can share it.
    command:
      "pnpm exec vite preview --outDir storybook-static --host 127.0.0.1 --strictPort --bypass-lock --port " + port,
    url: baseURL,
    reuseExistingServer: false,
  },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "firefox", use: { browserName: "firefox" } },
    { name: "webkit", use: { browserName: "webkit" } },
  ],
});
