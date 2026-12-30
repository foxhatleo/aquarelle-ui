import { expect, test } from "@playwright/test";

import { story } from "./story.js";

test("the current folder and the chosen note stay marked in forced colors", async ({ browserName, page }) => {
  test.skip(browserName !== "chromium", "Chromium emulates Windows forced colors.");
  await page.emulateMedia({ forcedColors: "active" });
  await story(page, "workflows-field-inbox--overview");
  const folder = page.getByRole("button", { name: "All notes" });
  const note = page.getByRole("button", { name: /North Jetty/ });
  const other = page.getByRole("button", { name: /Salt Marsh/ });
  await expect(folder).toHaveAttribute("aria-current", "true");
  await expect(note).toHaveAttribute("aria-pressed", "true");
  for (const chosen of [folder, note]) {
    await expect(chosen).toHaveCSS("outline-style", "solid");
    await expect(chosen).toHaveCSS("outline-width", "1px");
  }
  await expect(other).toHaveCSS("outline-style", "none");
  // Keyboard focus replaces the thin outline with the ring.
  await other.focus();
  await page.keyboard.press("Shift+Tab");
  await expect(note).toBeFocused();
  await expect(note).toHaveCSS("outline-width", "2px");
});
