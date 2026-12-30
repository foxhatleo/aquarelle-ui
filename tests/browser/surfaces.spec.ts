import { expect, test } from "@playwright/test";

import { story } from "./story.js";

test("searching menu actions supports an empty result and keyboard selection", async ({ page }) => {
  await story(page, "components-overlays-menu--menu-search");
  const trigger = page.getByRole("button", { name: "More actions" });
  await trigger.press("Enter");
  await expect(page.getByRole("dialog", { name: "More actions" })).toBeVisible();
  const field = page.getByPlaceholder("Search actions");
  await field.fill("xyzy");
  await expect(page.getByText("No matching actions")).toBeVisible();
  await expect(page.getByRole("menuitem")).toHaveCount(0);
  await field.fill("expo");
  await expect(page.getByRole("menuitem")).toHaveCount(1);
  await expect(page.getByRole("menu", { name: "Matching actions" })).toBeVisible();
  await field.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toContainText("Selected Export CSV");
  await expect(trigger).toBeFocused();
});

test("a disabled menu item stays distinct in forced colors", async ({ browserName, page }) => {
  test.skip(browserName !== "chromium", "Chromium emulates Windows forced colors.");
  await page.emulateMedia({ forcedColors: "active" });
  // A link cannot use the native attribute, so its item is disabled through the data attribute alone.
  const args = "component:a;dataAttributes.data-disabled:true";
  await page.goto(`/iframe.html?viewMode=story&id=components-overlays-menu--menu-item&args=${args}`);
  await page.getByRole("button", { name: "More actions" }).click();
  const item = page.getByRole("menuitem", { name: "Edit notes" });
  await expect(item).toHaveAttribute("aria-disabled", "true");
  await expect(item).toHaveJSProperty("tagName", "A");
  const gray = await page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement("i"));
    probe.style.color = "GrayText";
    return getComputedStyle(probe).color;
  });
  await expect(item).toHaveCSS("color", gray);
  await expect(page.getByRole("menuitem", { name: "Archive" })).not.toHaveCSS("color", gray);
});

test("the feedback pattern walks through one import and resets", async ({ page }) => {
  await page.clock.install();
  await story(page, "patterns--feedback");
  const button = (name: string) => page.getByRole("button", { name });
  // An example must not take focus from the page around it.
  await expect(button("Import observations")).not.toBeFocused();
  await expect(page.locator(".aq-empty").getByRole("button")).toHaveText("Import observations");
  await button("Import observations").press("Enter");
  // The first button left with the empty state. The next one keeps focus while it waits.
  const review = button("Review results");
  const progress = page.getByRole("progressbar", { name: "Rows checked" });
  await expect(review).toBeFocused();
  await expect(review).toHaveAttribute("aria-disabled", "true");
  await expect(page.getByText("Checked 5 of 14 rows in survey.csv.")).toBeVisible();
  expect(Number(await progress.getAttribute("aria-valuenow"))).toBeCloseTo((5 / 14) * 100);
  await review.press("Enter");
  await expect(progress).toBeVisible();
  await page.clock.runFor(1000);
  await expect(page.getByText("Checked 9 of 14 rows in survey.csv.")).toBeVisible();
  await page.clock.runFor(1000);
  await expect(page.getByText("Checked 14 of 14 rows in survey.csv.")).toBeVisible();
  await expect(progress).toHaveAttribute("aria-valuenow", "100");
  await expect(review).toHaveAttribute("aria-disabled", "false");
  await expect(review).toBeFocused();
  await review.press("Enter");
  await expect(page.getByRole("alert")).toContainText("Two rows need attention");
  await expect(button("Save 12 valid rows")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByText("12 observations saved", { exact: true })).toBeVisible();
  await expect(button("Start over")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "No observations yet" })).toBeVisible();
  await expect(button("Import observations")).toBeFocused();
});

test("feedback examples show what their guidance asks for", async ({ page }) => {
  const id = "components-feedback-";
  await story(page, id + "emptystate--playground");
  await expect(page.locator(".aq-empty").getByRole("button", { name: "Add reading" })).toBeVisible();
  await story(page, id + "emptystate--no-results");
  await expect(page.locator(".aq-empty").getByRole("button", { name: "Clear search" })).toBeVisible();
  await story(page, id + "ringprogress--playground");
  await expect(page.getByText("62% imported", { exact: true })).toBeVisible();
  await story(page, "components-data-display-timeline--playground");
  const items = page.locator(".mantine-Timeline-item");
  await expect(items).toHaveCount(3);
  await expect(items.nth(1)).toHaveAttribute("data-active", "true");
  await expect(items.nth(2)).toContainText("Planned for 24 June");
  await expect(items.nth(2)).not.toHaveAttribute("data-active");
  // The placeholder takes the space of what replaces it.
  const size = async (name: string) => {
    await story(page, id + "skeleton--" + name);
    return page.locator(".mantine-Card-root").boundingBox();
  };
  const loading = await size("playground");
  await expect(page.locator(".mantine-Skeleton-root")).toHaveCount(4);
  await expect(page.getByRole("status")).toHaveText("Loading the observation");
  const loaded = await size("loaded");
  await expect(page.getByText("North Jetty")).toBeVisible();
  expect(loading!.width).toBeCloseTo(loaded!.width, 0);
  expect(loading!.height).toBeCloseTo(loaded!.height, 0);
});
for (const [name, launch, next] of [
  ["modal", "Review import", "Check changes"],
  ["drawer", "Show filters", "Region details"],
] as const) {
  for (const click of [false, true])
    test(`${name} stack returns through the two openers after ${click ? "clicks" : "key presses"}`, async ({
      page,
    }) => {
      await story(page, "components-overlays-" + name + "--" + name + "-stack");
      const trigger = page.getByRole("button", { name: launch });
      const nested = page.getByRole("button", { name: next });
      for (const button of [trigger, nested]) await (click ? button.click() : button.press("Enter"));
      await expect(page.getByRole("dialog", { name: name === "modal" ? "Changes" : "Region" })).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(nested).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(trigger).toBeFocused();
    });
}

test("dismissed and hidden previews remain usable with a keyboard", async ({ page }) => {
  await story(page, "components-feedback-alert--interaction");
  const reset = page.getByRole("button", { name: "Show warning" });
  await expect(reset).toBeFocused();
  await reset.press("Space");
  await expect(page.getByRole("button", { name: "Dismiss warning" })).toBeFocused();
  await story(page, "components-motion-reveal--hidden");
  const reveal = page.getByRole("button", { name: "Station status" });
  await reveal.press("Enter");
  await expect(page.getByText("All stations are up to date.")).toBeVisible();
  await expect(reveal).toBeFocused();
});

test("a dismissed alert leaves the reader at the next control", async ({ page }) => {
  await story(page, "components-feedback-alert--between-controls");
  await page.getByRole("button", { name: "Dismiss warning" }).press("Enter");
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Import the rest" })).toBeFocused();
});
