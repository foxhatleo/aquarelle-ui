import { createRequire } from "node:module";

import type { AxeBuilder } from "@axe-core/playwright";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";
import type { BrowserCommand } from "vitest/node";

const source = import.meta.dirname + "/packages/react/src/";
const storybook = createRequire(import.meta.dirname + "/apps/storybook/package.json");
const icons = storybook.resolve("@phosphor-icons/react/package.json").replace("package.json", "dist/index.es.js");
const browserTests = "packages/react/test/**/*.browser.test.tsx";
type Results = Awaited<ReturnType<AxeBuilder["analyze"]>>;
const axe: { source: string } = createRequire(import.meta.resolve("@axe-core/playwright"))("axe-core");
const rules = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
// Return the accessibility failures of the mounted component. AxeBuilder would load axe into the frame of the test and
// the page around it again for each audit. All copies then answer each other, so every audit is slower than the last.
const audit: BrowserCommand<[]> = async ({ frame }) => {
  const test = await frame();
  if (!(await test.evaluate("'axe' in window"))) await test.evaluate(axe.source);
  // A color in the middle of a transition fails, although no one reads it. Endless movement has no end to wait for.
  await test.evaluate(() =>
    Promise.allSettled(
      document
        .getAnimations()
        .filter((animation) => Number.isFinite(animation.effect?.getComputedTiming().endTime))
        .map(({ finished }) => finished),
    ),
  );
  const run = `axe.run("body", { runOnly: ${JSON.stringify(rules)} })`;
  const { violations, incomplete } = await test.evaluate<Results>(run);
  // Axe leaves a name on an element without a role for review when that element has text.
  const nameless = incomplete.filter(({ id }) => id === "aria-prohibited-attr");
  return [...violations, ...nameless].flatMap(({ id, nodes }) =>
    nodes.map((node) => [id, node.html, node.failureSummary].join(" ")),
  );
};
// Move to the last pixel, where tests rarely put anything. From outside the page, Firefox misses the next hover.
const parkPointer: BrowserCommand<[]> = ({ page }) => {
  const { width, height } = page.viewportSize()!;
  return page.mouse.move(width - 1, height - 1);
};
/** Show the page as it prints. Put it back on screen afterwards. */
const media: BrowserCommand<["print" | "screen"]> = ({ page }, value) => page.emulateMedia({ media: value });
/** Imitate a Windows contrast theme until the test ends. WebKit has no such mode. */
const forcedColors: BrowserCommand<["active" | "none"]> = ({ page }, value) =>
  page.emulateMedia({ forcedColors: value });
/** The browsers start with reduced motion. Turn normal motion on for one test. */
const motion: BrowserCommand<["no-preference" | "reduce"]> = ({ page }, value) =>
  page.emulateMedia({ reducedMotion: value });
declare module "vitest/browser" {
  interface BrowserCommands {
    audit: () => Promise<string[]>;
    parkPointer: () => Promise<void>;
    media: (value: "print" | "screen") => Promise<void>;
    forcedColors: (value: "active" | "none") => Promise<void>;
    motion: (value: "no-preference" | "reduce") => Promise<void>;
  }
}
export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "unit",
          include: ["tests/**/*.test.{ts,tsx}", "packages/*/{src,test}/**/*.test.{ts,tsx}"],
          exclude: ["**/node_modules/**", browserTests],
        },
      },
      {
        // React's development build runs effects twice in StrictMode. The Storybook and consumer builds do not.
        define: { "process.env.NODE_ENV": JSON.stringify("development") },
        // The examples of the catalog import the package by name.
        resolve: {
          alias: [
            { find: /^@phosphor-icons\/react$/, replacement: icons },
            { find: /^@aquarelle-ui\/react$/, replacement: source + "index.ts" },
            { find: /^@aquarelle-ui\/react\/(\w+)$/, replacement: source + "$1/index.ts" },
          ],
        },
        // Only the examples import it, where Vite would find it in the middle of a run and load every page again.
        optimizeDeps: { include: ["@phosphor-icons/react"] },
        test: {
          name: "components",
          include: [browserTests],
          setupFiles: ["./packages/react/test/setup.ts"],
          testTimeout: 6000,
          browser: {
            enabled: true,
            headless: true,
            commands: { audit, media, forcedColors, motion, parkPointer },
            screenshotFailures: false,
            provider: playwright({ contextOptions: { reducedMotion: "reduce", locale: "en-US", timezoneId: "UTC" } }),
            instances: [{ browser: "chromium" }, { browser: "firefox" }, { browser: "webkit" }],
          },
        },
      },
    ],
  },
});
