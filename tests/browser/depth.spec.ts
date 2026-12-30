import { expect, test } from "@playwright/test";

import { zIndex } from "../../packages/tokens/dist/index.js";
import { story } from "./story.js";

test("the depth guide uses the published scale and opens a dialog above its drawer", async ({ page }) => {
  await story(page, "foundations--depth");
  const root = page.locator("html");
  for (const [name, level] of Object.entries(zIndex)) {
    await expect(root).toHaveCSS("--aq-z-" + name, String(level));
    if (name !== "step")
      await expect(page.getByRole("row").filter({ hasText: "--aq-z-" + name })).toContainText(String(level));
  }
  const drawer = page.getByRole("button", { name: "Open drawer" });
  const dialog = page.getByRole("button", { name: "Open dialog" });
  await drawer.press("Enter");
  await expect(page.locator(".mantine-Drawer-inner")).toHaveCSS("z-index", String(zIndex.modal));
  await dialog.press("Enter");
  await expect(page.locator(".mantine-Modal-inner")).toHaveCSS("z-index", String(zIndex.modal + zIndex.step));
  await page.keyboard.press("Escape");
  await expect(dialog).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(drawer).toBeFocused();
});

test("custom layers and built-in surfaces share CSS variables", async ({ page }) => {
  for (const [storyName, selector, layer] of [
    ["overlays-menu", "[role=menu]", "popover"],
    ["feedback-loadingoverlay", ".mantine-LoadingOverlay-root", "overlay"],
    ["accessibility-skiplink", ".aq-skip-link", "skip"],
  ] as const) {
    await story(page, "components-" + storyName + "--playground");
    if (layer === "popover") await page.getByRole("button", { name: "More actions" }).click();
    const surface = page.locator(selector);
    await expect(surface).toHaveCSS("z-index", String(zIndex[layer]));
    await page.addStyleTag({ content: `:root { --aq-z-${layer}: 536 }` });
    await expect(surface).toHaveCSS("z-index", "536");
  }
});
