import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";

import { AxeBuilder } from "@axe-core/playwright";
import { chromium, expect } from "@playwright/test";

import { auditBoxes } from "./catalog/audit-boxes.mjs";
import { auditControls } from "./catalog/audit-controls.mjs";
import { auditCopy } from "./catalog/audit-copy.mjs";
import { auditDocs, auditLinks } from "./catalog/audit-docs.mjs";
import { auditNeutrals } from "./catalog/audit-neutrals.mjs";
import { auditSpacing } from "./catalog/audit-spacing.mjs";
import { checkCatalog } from "./catalog/check-index.mjs";
import { shard, visits } from "./catalog/shard.mjs";
import { serve } from "./serve.mjs";

const cwd = "apps/storybook";
const notices = readFileSync(cwd + "/storybook-static/notices/third-party.txt", "utf8");
for (const name of ["@mantine/core", "@mantine/hooks", "@phosphor-icons/core", "@phosphor-icons/react"]) {
  const base = name === "@phosphor-icons/react" ? cwd : "packages/react";
  const license = readFileSync(`${base}/node_modules/${name}/LICENSE`, "utf8").replaceAll("\r\n", "\n").trim();
  assert.ok(notices.includes(name + " ") && notices.includes(license), `Missing Storybook notice for ${name}`);
}
const { entries } = JSON.parse(readFileSync(cwd + "/storybook-static/index.json", "utf8"));
checkCatalog(entries);
const ids = Object.values(entries)
  .filter((e) => e.type === "story")
  .map((e) => e.id);
const { values } = parseArgs({ options: { shard: { type: "string" } } });
const { part, first } = shard(visits(ids), values.shard);
const playgrounds = shard(
  ids.filter((id) => id.endsWith("--playground")),
  values.shard,
).part;
// These keep the direction of their own language, whatever the toolbar says.
const directions = {
  "workflows-localized-records--german": "ltr",
  "workflows-localized-records--arabic": "rtl",
  "workflows-localized-records--japanese": "ltr",
  "components-inputs-daterange--german": "ltr",
  "components-inputs-daterange--arabic": "rtl",
  "components-inputs-daterange--japanese": "ltr",
};
const issues = [];
let edits;
async function visit(browser, url, id, dark, alternate = false) {
  const scheme = dark ? "dark" : "light";
  const direction = dark !== alternate ? "rtl" : "ltr";
  const context = await browser.newContext({
    viewport: { width: dark !== alternate ? 320 : 1000, height: 840 },
    reducedMotion: alternate ? "no-preference" : "reduce",
    colorScheme: scheme,
  });
  const page = await context.newPage();
  const log = (...args) => {
    issues.push(id);
    console.error(id, scheme, ...args);
  };
  page.on("pageerror", (error) => log(error.message.slice(0, 180)));
  page.on("console", (m) => {
    if (m.type() === "error") log(m.text().slice(0, 180));
  });
  try {
    await page.goto(
      url +
        "/iframe.html?viewMode=story&externalAudit=1&id=" +
        id +
        "&globals=appearance:" +
        scheme +
        ";direction:" +
        direction +
        ";accent:" +
        (alternate ? (dark ? "iris" : "olive") : dark ? "rose" : "aqua"),
    );
    await expect(page.locator("main").first()).toBeVisible({ timeout: 3500 });
    await expect(page.locator("html")).toHaveAttribute("data-mantine-color-scheme", scheme);
    await expect(page.locator("html")).toHaveAttribute("dir", directions[id] ?? direction);
    await expect(page.locator("#storybook-root")).toHaveAttribute("data-completed", id);
    await auditCopy(page.locator("#storybook-root"), id);
    await auditLinks(page.locator("#storybook-root"), entries, id);
    await auditNeutrals(page, id).catch((error) => log(error.message));
    await auditBoxes(page).catch((error) => log(error.message));
    await auditSpacing(page).catch((error) => log(error.message));
    await page.evaluate(() => document.fonts.ready);
    const width = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    if (width > 1) log("horizontal overflow", width);
    // Axe would measure the contrast of a panel that is still fading in.
    await page.waitForFunction(() => document.getAnimations().every((one) => one.animationName !== "aq-fade"));
    const results = await new AxeBuilder({ page })
      .include("body")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    for (const { id: rule, nodes } of results.violations)
      log(
        rule,
        nodes.slice(0, 3).map((n) => [n.target.join(" ").slice(0, 90), n.failureSummary.slice(0, 230)]),
      );
  } catch (error) {
    log(error.message.slice(0, 250));
  } finally {
    await context.close();
  }
}
// Vite allows one preview per project. Each part reads the same build on its own port, so skip that lock.
await serve(
  "./node_modules/.bin/vite",
  ["preview", "--outDir", "storybook-static", "--host", "127.0.0.1", "--strictPort", "--bypass-lock"],
  { cwd, stdio: "inherit" },
  async (url) => {
    const browser = await chromium.launch();
    try {
      // The Docs audit covers the whole catalog, so only one part needs it.
      if (first) await auditDocs(browser, url, entries);
      edits = await auditControls(browser, url, playgrounds);
      const work = [...part];
      while (work.length)
        await Promise.all(work.splice(0, 4).map(({ id, dark, alternate }) => visit(browser, url, id, dark, alternate)));
    } finally {
      await browser.close();
    }
  },
);
assert.ok(ids.length >= 31);
for (const id of [
  "start-here--introduction",
  "foundations--color",
  "examples--article",
  "examples--validation",
  "examples--review-workflow",
  "patterns--overlays",
  "patterns--utilities",
])
  assert.ok(ids.includes(id), id);
assert.deepEqual([...new Set(issues)], []);
console.log(
  "Verified",
  part.length,
  "visits to",
  ids.length,
  "Storybook examples",
  values.shard ? "in part " + values.shard : "in both schemes",
);
console.log("Applied", edits, "empty values to the controls of", playgrounds.length, "Playgrounds");
