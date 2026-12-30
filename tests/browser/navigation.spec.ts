import { expect, test } from "@playwright/test";

import { story } from "./story.js";

for (const direction of ["ltr", "rtl"])
  test(`nested navigation opens from the keyboard and its arrow follows ${direction}`, async ({ page }) => {
    await story(page, "components-navigation-navlink--nested");
    await page.evaluate((dir) => document.documentElement.setAttribute("dir", dir), direction);
    const parent = page.getByRole("button", { name: "Stations" });
    // Both turns add up: the arrow itself, and its section when the parent is open.
    const angle = () =>
      parent.locator("svg").evaluate((svg) =>
        [svg, svg.parentElement!].reduce((sum, node) => {
          const { a, b } = new DOMMatrix(getComputedStyle(node).transform);
          return sum + Math.round((Math.atan2(b, a) * 180) / Math.PI);
        }, 0),
      );
    await expect.poll(angle).toBe(direction === "rtl" ? 90 : -90);
    await parent.press("Enter");
    await expect(page.getByRole("link", { name: "Harbour" })).toBeVisible();
    await expect.poll(angle).toBe(0);
    await parent.press("Space");
    await expect(parent).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByRole("button", { name: "Archive" })).toBeDisabled();
  });
