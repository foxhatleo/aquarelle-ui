import { expect, test } from "@playwright/test";

import { story } from "./story.js";

for (const [id, trigger, content, role, focused] of [
  ["popover--popover-context-menu", "Show details", "Sampled twice a day.", "dialog", "Show details"],
  ["menu--menu-context-menu", "More actions", "Edit notes", "menu", "Edit notes"],
] as const)
  test(`the content behind a right-click also opens from a button in ${id}`, async ({ page }) => {
    await story(page, "components-overlays-" + id);
    const button = page.getByRole("button", { name: trigger });
    const panel = page.getByRole(role).filter({ hasText: content });
    for (const key of ["Enter", "Space"]) {
      await button.press(key);
      await expect(panel).toBeVisible();
      // A menu appears a few milliseconds before focus enters it. Escape in between would reach the button.
      await expect(page.locator(":focus")).toHaveText(focused);
      await page.keyboard.press("Escape");
      await expect(panel).toBeHidden();
    }
    await page.getByText("Harbour station").click({ button: "right" });
    await expect(panel).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
  });

test("Escape leaves a confirmation without closing the form behind it", async ({ page }) => {
  await story(page, "components-feedback-confirmdialog--inside-drawer");
  await page.getByRole("button", { name: "Edit station" }).press("Enter");
  const field = page.getByRole("textbox", { name: "Station name" });
  await field.fill("Lighthouse");
  const remove = page.getByRole("button", { name: "Remove station" });
  await remove.press("Enter");
  await expect(page.getByRole("button", { name: "Cancel" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(remove).toBeFocused();
  await expect(field).toHaveValue("Lighthouse");
});

test("a dialog footer keeps its actions at the end edge and in view", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 560 });
  for (const [id, action, open] of [
    ["modal--footer", "Import", "Review import"],
    ["drawer--footer", "Done", "Show filters"],
  ] as const) {
    await story(page, "components-overlays-" + id);
    for (const dir of ["ltr", "rtl"]) {
      await page.evaluate((value) => (document.documentElement.dir = value), dir);
      await page.getByRole("button", { name: open }).click();
      const button = page.getByRole("dialog").getByRole("button", { name: action, exact: true });
      await expect(button).toBeInViewport({ ratio: 1 });
      const panel = (await page.getByRole("dialog").boundingBox())!;
      const box = (await button.boundingBox())!;
      expect(panel.y + panel.height - box.y - box.height).toBeCloseTo(16, 0);
      const end = dir === "ltr" ? panel.x + panel.width - box.x - box.width : box.x - panel.x;
      expect(end).toBeCloseTo(16, 0);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
    }
  }
});
