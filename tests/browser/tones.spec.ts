import { expect, test, type Locator } from "@playwright/test";

import { story } from "./story.js";

const styles = (part: Locator, pseudo?: string) =>
  part.evaluate((element, name) => {
    const { color, backgroundColor, borderTopColor, borderTopStyle, borderTopWidth, fill } = getComputedStyle(
      element,
      name,
    );
    return { color, backgroundColor, borderTopColor, borderTopStyle, borderTopWidth, fill };
  }, pseudo);

test("badges and alerts keep their edge, words and mark in forced colors", async ({ browserName, page }) => {
  test.skip(browserName !== "chromium", "Chromium emulates Windows forced colors.");
  await page.emulateMedia({ forcedColors: "active" });
  for (const id of ["components-data-display-badge--tones", "components-feedback-alert--tones"]) {
    await story(page, id);
    const items = page.locator(id.includes("alert") ? "[role=alert]" : ".aq-badge");
    await expect(items).toHaveCount(5);
    for (const item of await items.all()) {
      const { color, backgroundColor, borderTopColor, borderTopStyle, borderTopWidth } = await styles(item);
      expect([borderTopStyle, borderTopWidth]).toEqual(["solid", "1px"]);
      expect(borderTopColor).not.toBe(backgroundColor);
      expect(color).not.toBe(backgroundColor);
      if (id.includes("alert")) {
        await expect(item.locator("svg")).toBeVisible();
        expect((await styles(item.locator("svg path"))).fill).toBe(color);
      }
    }
  }
});

test("a badge keeps its dot in forced colors", async ({ browserName, page }) => {
  test.skip(browserName !== "chromium", "Chromium emulates Windows forced colors.");
  await page.emulateMedia({ forcedColors: "active" });
  await story(page, "components-data-display-badge--tone-dots");
  await expect(page.locator(".aq-badge")).toHaveCount(5);
  for (const badge of await page.locator(".aq-badge").all()) {
    const { backgroundColor } = await styles(badge);
    expect((await styles(badge, "::before")).backgroundColor).not.toBe(backgroundColor);
  }
});

test("a status and an invalid field keep their edges in forced colors", async ({ browserName, page }) => {
  test.skip(browserName !== "chromium", "Chromium emulates Windows forced colors.");
  await page.emulateMedia({ forcedColors: "active" });
  await story(page, "examples--review-queue");
  const status = page.locator(".aq-status").first();
  const { backgroundColor, borderTopColor, borderTopStyle } = await styles(status);
  expect(borderTopStyle).toBe("solid");
  expect(borderTopColor).not.toBe(backgroundColor);
  await story(page, "patterns--fields");
  const valid = page.getByRole("textbox", { name: "Station name" });
  const invalid = page.getByRole("textbox", { name: "Reference" });
  await expect(valid).toHaveCSS("border-top-width", "1px");
  await expect(invalid).toHaveCSS("border-top-width", "2px");
  expect((await invalid.boundingBox())!.height).toBe((await valid.boundingBox())!.height);
});
