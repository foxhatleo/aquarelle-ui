import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { story } from "./story.js";

const parts = (page: Page) => {
  const dialog = page.getByRole("dialog", { name: "Color picker" });
  return {
    dialog,
    field: page.getByRole("textbox", { name: "Map marker" }),
    opener: page.getByRole("button", { name: "Open color picker" }),
    area: dialog.getByRole("slider", { name: "Saturation and brightness" }),
    number: (name: string) => dialog.getByRole("spinbutton", { name, exact: true }),
  };
};

test("a color can be mixed with the keyboard alone", async ({ page }) => {
  await story(page, "components-inputs-colorinput--playground");
  const { dialog, field, opener, area, number } = parts(page);
  await field.focus();
  await page.keyboard.press("Tab");
  await expect(opener).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(area).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(dialog.getByRole("slider", { name: "Hue" })).toBeFocused();
  for (const [name, value] of Object.entries({ Red: "34", Green: "85", Blue: "136" })) {
    await page.keyboard.press("Tab");
    await expect(number(name)).toBeFocused();
    // Tab selects the old number, so typing replaces it.
    await page.keyboard.type(value);
  }
  await expect(dialog.getByRole("textbox", { name: "Hex" })).toHaveValue("#225588");
  await page.keyboard.press("Enter");
  await expect(dialog).toBeHidden();
  await expect(field).toBeFocused();
  await expect(field).toHaveValue("#225588");
  await expect(opener).toBeHidden();
});

test("a drag that ends outside the dialog keeps it open, and both ends of the area are in reach", async ({ page }) => {
  await story(page, "components-inputs-colorinput--dialog");
  const { dialog, area, number } = parts(page);
  await expect(area).toBeFocused();
  // Let the locator wait for the slider to settle before starting the drag.
  await area.hover({ position: { x: 40, y: 40 } });
  const box = (await area.boundingBox())!;
  await page.mouse.down();
  await page.mouse.move(box.x + 60, 10, { steps: 4 });
  await page.mouse.move(20, 10, { steps: 4 });
  await page.mouse.up();
  await expect(area).toHaveAttribute("aria-valuetext", "Saturation 0%, brightness 100%");
  await expect(dialog).toBeVisible();
  // White has no hue of its own, but the one from before is still there.
  await expect(number("Hue")).toHaveValue("210");
});

test("the dialog loads when it is first needed, and a failed attempt can be repeated", async ({ page }) => {
  const loaded: string[] = [];
  let offline = true;
  await page.route(/color-dialog.*\.js/, async (route) => {
    loaded.push(route.request().url());
    await (offline ? route.abort() : route.continue());
  });
  await story(page, "components-inputs-colorinput--playground");
  const { dialog, field, opener, area } = parts(page);
  await field.click();
  await expect(opener).toBeVisible();
  expect(loaded).toEqual([]);
  await opener.click();
  await expect.poll(() => loaded.length).toBeGreaterThan(0);
  await expect(opener).toBeVisible();
  await expect(dialog).toBeHidden();
  offline = false;
  await expect(async () => {
    await opener.click({ timeout: 1000 });
    await expect(area).toBeFocused({ timeout: 1000 });
  }).toPass();
});

for (const [width, height] of [
  [320, 480],
  [523, 700],
] as const)
  for (const direction of ["ltr", "rtl"])
    test(`every number is in view when it has the focus at ${width}px in ${direction}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto(
        "/iframe.html?viewMode=story&externalAudit=1&id=components-inputs-colorinput--dialog-with-opacity&globals=appearance:dark;direction:" +
          direction,
      );
      const { dialog, area } = parts(page);
      await expect(area).toBeFocused();
      const stops = dialog.locator("input, [role=slider], button");
      for (let i = 0; i < (await stops.count()); i++) {
        await page.keyboard.press("Tab");
        const covered = await page.evaluate(() => {
          const node = document.activeElement!;
          const { left, top, width: w, height: h } = node.getBoundingClientRect();
          return !node.contains(document.elementFromPoint(left + w / 2, top + h - 2));
        });
        expect(covered, String(i)).toBe(false);
      }
      expect(await dialog.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
      const { violations } = await new AxeBuilder({ page }).include("[role=dialog]").analyze();
      expect(violations.map(({ id }) => id)).toEqual([]);
    });
