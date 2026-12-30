import { expect, test } from "@playwright/test";

import { story } from "./story.js";
test("Code and changes", async ({ page }) => {
  await story(page, "workflows-code-and-changes--overview");
  const block = page.locator(".plate .aq-snippet:visible").first();
  await page.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          document.body.dataset.copied = text;
        },
      },
    }),
  );
  await expect(block.getByText("depth.ts", { exact: true })).toHaveCount(0);
  await expect(block.getByRole("button", { name: "Wrap lines" })).toHaveCount(0);
  await block.getByRole("button", { name: "Copy code depth.ts", exact: true }).click();
  // The button copies the file without its line numbers.
  const code = (await block.locator(".aq-line > span:last-child").allTextContents()).join("");
  expect(code).toMatch(/^\/\*\* One row of survey\.csv\. \*\/\nexport interface Reading \{\n[^]+\n\}\n$/);
  await expect(page.locator("body")).toHaveAttribute("data-copied", code);
  await expect(block.locator(".aq-snippet-name")).toHaveText("TypeScript");
  await expect(block.locator('[data-syntax="keyword"]').first()).toHaveText("export");
  await page.getByRole("button", { name: "Copy visible lines" }).click();
  await expect(page.locator("body")).toHaveAttribute(
    "data-copied",
    /^11:31:52 Read North Jetty, 0\.16 m\n(.+\n){6}11:31:53 Saved 6 readings$/,
  );
  await expect(page.getByText("Last 8 of 20", { exact: true })).toBeVisible();
  await page.getByRole("tab", { name: "survey.csv" }).click();
  await page.setViewportSize({ width: 320, height: 700 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await expect(block.getByRole("region")).toBeVisible();
  await block.getByRole("button", { name: "Wrap lines" }).click();
  await expect(block.getByRole("region")).toHaveCount(0);
  await page.getByRole("tab", { name: "depth.ts" }).click();
  await page.getByRole("tab", { name: "survey.csv" }).click();
  await expect(block.getByRole("button", { name: "Wrap lines" })).toHaveAttribute("aria-pressed", "true");
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
  await block.getByRole("button", { name: "Copy code" }).click();
  await expect(block.getByText(/Select the code/)).toBeVisible();
});
