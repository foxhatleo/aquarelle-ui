import { defineConfig } from "@playwright/test";

import base from "./playwright.config.js";

const wsEndpoint = process.env.VISUAL_ENDPOINT;
if (!wsEndpoint) throw new Error("Run pnpm test:visual. It starts the pinned browser image.");
export default defineConfig({
  ...base,
  testDir: "tests/visual",
  fullyParallel: true,
  // Each worker starts its own browser in the container. Docker often has two processors and 2 GB, too little for more.
  workers: 2,
  use: { ...base.use, connectOptions: { wsEndpoint, exposeNetwork: "<loopback>" } },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "firefox", use: { browserName: "firefox" }, grep: /@engines/ },
    { name: "webkit", use: { browserName: "webkit" }, grep: /@engines/ },
  ],
  // The pinned image renders the same pixels every time. A looser match once hid a change to every neutral color.
  expect: { toHaveScreenshot: { animations: "disabled", maxDiffPixels: 0, threshold: 0 } },
  snapshotPathTemplate: "{testDir}/baselines/{projectName}/{arg}{ext}",
});
