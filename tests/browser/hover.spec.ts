import { expect, test, type Locator } from "@playwright/test";

import { story } from "./story.js";

const token = (part: Locator, name: string) =>
  part.evaluate((element, role) => {
    const probe = element.ownerDocument.body.appendChild(document.createElement("i"));
    probe.style.color = `var(--aq-${role})`;
    const { color } = getComputedStyle(probe);
    probe.remove();
    return color;
  }, name);

test("a default button has a pressed fill of its own", async ({ page }) => {
  await page.goto("/iframe.html?viewMode=story&id=components-actions-button--playground&args=variant:default");
  const button = page.locator("#storybook-root .aq-button");
  await button.hover();
  await expect(button).toHaveCSS("background-color", await token(button, "surface-hover"));
  await page.mouse.down();
  await expect(button).toHaveCSS("background-color", await token(button, "surface-pressed"));
  await page.mouse.up();
});

test("tabs and rows on a touch screen show the hover fill only while held", async ({ browser, browserName }) => {
  test.skip(browserName !== "chromium", "Only Chromium emulates a screen without hover.");
  const context = await browser.newContext({ isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  const page = await context.newPage();
  for (const [id, selector] of [
    ["components-navigation-tabs--playground", '.aq-tab[aria-selected="false"]'],
    ["components-data-display-accordion--playground", ".aq-accordion-control"],
  ] as const) {
    await story(page, id);
    expect(await page.evaluate(() => matchMedia("(hover: none)").matches)).toBe(true);
    const control = page.locator("#storybook-root " + selector).first();
    const { x, y, width, height } = (await control.boundingBox())!;
    const fill = await token(control, "surface-hover");
    await page.mouse.move(x + width / 2, y + height / 2);
    await expect(control).not.toHaveCSS("background-color", fill);
    await page.mouse.down();
    await expect(control).toHaveCSS("background-color", fill);
    await page.mouse.up();
  }
  await context.close();
});
