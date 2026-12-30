import { expect, test } from "@playwright/test";

import { story } from "./story.js";

test("a brand ramp and larger buttons can be previewed on the Theme page", async ({ page }) => {
  await story(page, "foundations--customization");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Theme");
  const primary = page.getByRole("button", { name: "Save changes" });
  const quiet = page.getByRole("button", { name: "Save a copy" });
  await expect(primary).toHaveCSS("background-color", "rgb(0, 99, 201)");
  const [before, height] = [
    await quiet.evaluate((element) => getComputedStyle(element).color),
    (await primary.boundingBox())!.height,
  ];
  const toggle = page.getByRole("switch", { name: "Use the brand theme" });
  await toggle.press("Space");
  await expect(primary).toHaveCSS("background-color", "rgb(90, 69, 184)");
  // Mantine's own variables follow the ramp too, which a scope inside the page could not show.
  await expect(quiet).not.toHaveCSS("color", before);
  expect((await primary.boundingBox())!.height).toBeGreaterThan(height);
  await expect(toggle).toBeFocused();
  await toggle.press("Space");
  await expect(primary).toHaveCSS("background-color", "rgb(0, 99, 201)");
});

test("the ramp in the example has readable pairs in both schemes", async ({ page }) => {
  await story(page, "foundations--customization");
  await expect(page.getByText("contrastIssues").first()).toBeVisible();
  await expect(page.getByText("0 pairs below the minimum")).toBeVisible();
});

test("the Theme page lists the props of the provider", async ({ page }) => {
  await story(page, "foundations--customization");
  await page.getByText(/^Events/).click();
  for (const name of ["accent", "extendTheme", "labels", "onAppearanceChange"])
    await expect(page.getByRole("rowheader", { name: new RegExp("^" + name) }).first()).toBeVisible();
  await expect(page.getByRole("rowheader", { name: "children Required" })).toBeVisible();
});

test("the appearance example changes the scheme and the toolbar", async ({ page }) => {
  await page.goto("/?path=/story/foundations--dark-mode");
  const frame = page.frameLocator("#storybook-preview-iframe");
  const html = frame.locator("html");
  await expect(html).toHaveAttribute("data-mantine-color-scheme", "light");
  await frame.getByRole("radio", { name: "Light" }).press("ArrowRight");
  await expect(frame.getByRole("radio", { name: "Dark" })).toBeChecked();
  await expect(html).toHaveAttribute("data-mantine-color-scheme", "dark");
  await expect(page).toHaveURL(/appearance:dark/);
  await frame.getByRole("button", { name: "Reset to the system setting" }).click();
  await expect(frame.getByRole("radio", { name: "System" })).toBeChecked();
  await expect(page).toHaveURL(/appearance:system/);
});
