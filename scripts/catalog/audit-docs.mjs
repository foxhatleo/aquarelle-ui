import { readFileSync } from "node:fs";

import { AxeBuilder } from "@axe-core/playwright";
import { expect } from "@playwright/test";

import inventory from "../../apps/storybook/src/catalog/inventory.json" with { type: "json" };
import { auditCopy } from "./audit-copy.mjs";

/** Expect every link to another page of the catalog to lead somewhere. */
export async function auditLinks(root, entries, name) {
  const links = await root
    .locator("a[href*='?path=']")
    .evaluateAll((nodes) => nodes.map((node) => new URL(node.href).searchParams.get("path")));
  for (const path of links) {
    const [, view, id] = path.split("/");
    expect(entries[id]?.type, name + " links to " + path).toBe(view);
  }
}

// Reuse a browser context for these read-only visits. Each navigation still uses
// a fresh document, including the theme provider, focus state and source loader.
export async function auditDocs(browser, url, entries) {
  const { index } = JSON.parse(readFileSync("apps/storybook/.cache/props.json", "utf8"));
  const failures = [];
  const advice = new Map();
  const queue = Object.values(entries).filter((e) => e.type === "docs");
  async function run() {
    // Axe opens a page of its own beside this one, so both need a context.
    const context = await browser.newContext({
      viewport: { width: 320, height: 800 },
      colorScheme: "dark",
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(0, 140));
    });
    try {
      while (queue.length) {
        const entry = queue.shift();
        const name = entry.title.split("/").at(-1);
        await page.goto(
          url +
            "/iframe.html?viewMode=docs&externalAudit=1&id=" +
            entry.id +
            "&globals=appearance:dark;accent:plum;direction:rtl",
        );
        const guide = page.locator(".aq-guide");
        await expect(guide.locator("h1").first(), entry.id).toHaveText(name);
        // A page with an example of its own shows that code in a tab. The others show the file behind the preview.
        const source = guide.locator(":scope > .example > summary");
        if (await guide.getByRole("tab", { name: "Interactive example" }).count())
          await expect(source, entry.id).toHaveCount(0);
        else await expect(source, entry.id).toHaveText("Playground source");
        await auditCopy(guide, entry.id);
        await expect(guide.getByRole("link", { name: "Open Playground" })).toHaveAttribute(
          "href",
          new RegExp(entry.id.replace(/--docs$/, "--playground")),
        );
        const rows = await guide.locator(":scope > .reference summary span").allTextContents();
        expect(
          rows.reduce((sum, count) => sum + Number(count), 0),
          name,
        ).toBe(index[name].length);
        const parts = await guide.locator(".guide-parts > details > summary").allTextContents();
        expect(parts, name).toEqual([...(inventory.parts[name] ?? []), ...(inventory.nested[name] ?? [])]);
        await auditLinks(guide, entries, entry.id);
        // The same words on two pages tell nobody which of the two to use.
        for (const selector of ["header > p", ":scope > h2:text-is('Usage') + p"]) {
          const text = await guide.locator(selector).textContent();
          expect(advice.get(text), name + " repeats the advice of another page: " + text).toBeUndefined();
          advice.set(text, name);
        }
        await page.evaluate(() => document.fonts.ready);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        if (overflow > 1) errors.push("overflow " + overflow);
        const { violations } = await new AxeBuilder({ page })
          .options({
            runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
            rules: { "landmark-one-main": { enabled: true }, region: { enabled: true } },
          })
          .analyze();
        for (const { id, nodes } of violations)
          errors.push(id + " " + nodes.slice(0, 3).map((node) => node.target.join(" ")));
        if (errors.length) failures.push([entry.id, ...errors.splice(0)]);
      }
    } finally {
      await context.close();
    }
  }
  await Promise.all(Array.from({ length: 4 }, run));
  expect(failures).toEqual([]);
}
