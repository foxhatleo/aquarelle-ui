import { expect, test } from "@playwright/test";

import { story } from "./story.js";

test("application CSS on the root changes shared sizes in the built stylesheet", async ({ page }) => {
  await story(page, "patterns--fields");
  const field = page.locator("#storybook-root .aq-input").first();
  await expect(field).toHaveCSS("height", "36px");
  // The build adds the sizes after its import of the Mantine layer. An earlier rule would drop that import.
  await expect(page.locator("#storybook-root .mantine-Stack-root").first()).toHaveCSS("flex-direction", "column");
  await page.addStyleTag({ content: "@media (min-width: 1px) { :root { --aq-control-sm: 2.75rem } }" });
  await expect(field).toHaveCSS("height", "44px");
});
