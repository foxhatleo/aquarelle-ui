import { readFileSync } from "node:fs";

import { expect, test, type Locator, type Page } from "@playwright/test";

import { colorVariables } from "../../packages/tokens/dist/index.js";

const light = colorVariables("aqua", "light");
const dark = colorVariables("aqua", "dark");
/** The computed colors of a scope. The build may drop spaces from a shadow. */
async function values(scope: Locator) {
  const found = await scope.evaluate((element, names) => {
    const style = getComputedStyle(element);
    return Object.fromEntries(names.map((name) => [name, style.getPropertyValue(name).trim()]));
  }, Object.keys(light));
  return compact(found);
}
const compact = (colors: Record<string, string>) =>
  Object.fromEntries(Object.entries(colors).map(([name, value]) => [name, value.replaceAll(/\s+/g, "")]));

async function open(page: Page, id: string) {
  await page.goto(`/iframe.html?viewMode=story&id=${id}&globals=appearance:dark;accent:aqua`);
  await expect(page.locator("#storybook-root")).toHaveAttribute("data-completed", id);
}

test("standalone pages print in the light colors, whether dark was chosen or follows the system", async ({ page }) => {
  await page.setContent(
    '<div class="aq-theme" data-appearance="dark">Chosen</div><div class="aq-theme" id="system">System</div>',
  );
  await page.addStyleTag({ content: readFileSync("packages/tokens/dist/styles.css", "utf8") });
  await page.emulateMedia({ colorScheme: "dark" });
  for (const scope of await page.locator(".aq-theme").all()) expect(await values(scope)).toEqual(compact(dark));
  await page.emulateMedia({ colorScheme: "dark", media: "print" });
  for (const scope of await page.locator(".aq-theme").all()) {
    expect(await values(scope)).toEqual(compact(light));
    await expect(scope).toHaveCSS("color-scheme", "light");
  }
});

test("a dark React page has light colors on paper before any script reacts", async ({ page }) => {
  await open(page, "examples--article");
  const root = page.locator("html");
  expect(await values(root)).toEqual(compact(dark));
  await page.emulateMedia({ media: "print" });
  await expect(root).toHaveAttribute("data-mantine-color-scheme", "dark");
  expect(await values(root)).toEqual(compact(light));
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(249, 248, 246)");
  await page.emulateMedia({ media: "screen" });
  expect(await values(root)).toEqual(compact(dark));
});

test("a real print job announces itself and gives the page back", async ({ browserName, page }) => {
  test.skip(browserName !== "chromium", "Only Chromium prints without a dialog.");
  await open(page, "components-navigation-pagination--playground");
  await page.evaluate(() => {
    const seen: string[] = [];
    Object.assign(window, { seen });
    const note = (event: Event) => seen.push(event.type + " " + document.documentElement.dataset.mantineColorScheme);
    window.addEventListener("beforeprint", note);
    window.addEventListener("afterprint", note);
  });
  await page.pdf();
  expect(await page.evaluate("seen")).toEqual(["beforeprint light", "afterprint dark"]);
});
