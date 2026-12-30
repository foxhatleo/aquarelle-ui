import assert from "node:assert/strict";

import { expect } from "@playwright/test";

import {
  accents,
  colorVariables,
  defaultAccent,
  fontVariables,
  foundationVariables,
  semanticColors,
} from "../packages/tokens/dist/index.js";

function rgb(hex) {
  return (
    "rgb(" +
    hex
      .slice(1)
      .match(/../g)
      .map((s) => parseInt(s, 16))
      .join(", ") +
    ")"
  );
}

/** A consumer's build may shorten the values in the stylesheet, such as 0.5rem to .5rem and 120ms to .12s. */
function shorten(values) {
  const short = (value) =>
    value
      .replaceAll(/(\d+)ms\b/g, (_, time) => time / 1000 + "s")
      .replaceAll(/\b0\./g, ".")
      .replaceAll(", ", ",");
  return Object.fromEntries(Object.entries(values).map(([name, value]) => [name, short(value)]));
}

async function compareTokens(scope, accent, scheme) {
  const expected = { ...colorVariables(accent, scheme), ...foundationVariables, ...fontVariables() };
  const values = await scope.evaluate((element, keys) => {
    const css = getComputedStyle(element);
    return Object.fromEntries(keys.map((k) => [k, css.getPropertyValue(k).trim()]));
  }, Object.keys(expected));
  assert.deepEqual(shorten(values), shorten(expected), `${accent}/${scheme} computed values`);
}

export async function checkPalettes(browser, url, consumer) {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const markup = accents.map((a) => `<div class="aq-theme" data-accent="${a}">${a}</div>`).join("");
  await page.setContent(markup + '<div id="defaults" class="aq-theme"></div>');
  await page.addStyleTag({ path: consumer.resolve("@aquarelle-ui/tokens/styles.css") });
  for (const scheme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme: scheme });
    await compareTokens(page.locator("#defaults"), defaultAccent, scheme);
    for (const accent of accents) {
      const scope = page.locator(`[data-accent="${accent}"]`);
      await compareTokens(scope, accent, scheme);
      const opposite = scheme === "light" ? "dark" : "light";
      await scope.evaluate((el, value) => (el.dataset.appearance = value), opposite);
      await compareTokens(scope, accent, opposite);
      await scope.evaluate((el) => delete el.dataset.appearance);
    }
  }
  for (const accent of accents) {
    await page.goto(url + "?accent=" + accent);
    const action = page.getByRole("button", { name: "Review changes" });
    await expect(action).toBeVisible();
    for (const scheme of ["light", "dark"]) {
      await page.emulateMedia({ colorScheme: scheme });
      const root = page.locator("html");
      await expect(root).toHaveAttribute("data-mantine-color-scheme", scheme);
      await compareTokens(root, accent, scheme);
      const colors = semanticColors(accent, scheme);
      for (const type of ["checkbox", "radio"]) {
        const choice = page.locator('input.aq-choice[type="' + type + '"]');
        await expect(choice).toHaveCSS("background-color", rgb(colors["accent-fill"]));
        await expect(choice.locator("+ .aq-choice-icon")).toHaveCSS("color", rgb(colors["on-accent"]));
      }
      const current = page.locator('[aria-current="page"]');
      await expect(current).toHaveCSS("background-color", rgb(colors["accent-subtle"]));
      await expect(current).toHaveCSS("color", rgb(colors["on-accent-subtle"]));
      const tab = page.getByRole("tab", { selected: true });
      const pill = () => tab.evaluate((element) => getComputedStyle(element, "::after").backgroundColor);
      await expect.poll(pill).toBe(rgb(colors["accent-fill"]));
      await expect(tab).toHaveCSS("color", rgb(colors["on-accent"]));
      await expect(page.getByRole("button", { name: "Next page" })).toBeVisible();
      const light = page.getByRole("button", { name: "Share draft" });
      await expect(light).toHaveCSS("height", "44px");
      await expect(light).toHaveCSS("color", rgb(colors["on-accent-subtle"]));
      await light.hover();
      await expect(light).toHaveCSS("background-color", rgb(colors["accent-subtle-hover"]));
      await expect(page.locator('button[lang="de"]')).toHaveCSS("color", rgb(colors.accent));
      // The pointer is on Share draft. The viewport origin may be inside Review changes after scrolling.
      await expect(action).toHaveCSS("background-color", rgb(colors["accent-fill"]));
      await expect(action).toHaveCSS("color", rgb(colors["on-accent"]));
      await action.hover();
      await expect(action).toHaveCSS("background-color", rgb(colors["accent-fill-hover"]));
      await page.mouse.down();
      await expect(action).toHaveCSS("background-color", rgb(colors["accent-fill-pressed"]));
      await page.mouse.move(0, 0);
      await page.mouse.up();
    }
  }
  await page.close();
  console.log(`Verified standalone and React schemes for ${accents.length} accents`);
}
