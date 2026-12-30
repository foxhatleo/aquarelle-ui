import { expect, test } from "@playwright/test";

import { story } from "./story.js";
test("Research workspace", async ({ page }) => {
  await story(page, "workflows-research-workspace--overview");
  await page.getByRole("link", { name: "Ask about the report" }).click();
  await expect(page.getByRole("link", { name: "Ask about the report" })).toHaveAttribute("aria-current", "location");
  const question = page.getByRole("textbox");
  const send = page.getByRole("button", { name: "Send", exact: true });
  await expect(question).toHaveValue("");
  await expect(question).toHaveAttribute("placeholder", "Ask about the report…");
  await expect(send).toBeDisabled();
  await page.getByRole("button", { name: "Which reading confirms the correction?" }).click();
  await expect(question).toHaveValue("Which reading confirms the correction?");
  await expect(question).toBeFocused();
  await send.click();
  await page.getByRole("link", { name: /Check the gauge/ }).click();
  await expect(page.locator("#gauge")).toBeFocused();
  await page.getByRole("button", { name: "Original station record" }).click();
  await expect(page.getByText("jetty.csv", { exact: true })).toBeVisible();
  const apply = page.getByRole("button", { name: "Apply correction" });
  await apply.press("Enter");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText("Correction recorded", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Undo correction" })).toBeFocused();
  await expect(page.getByRole("heading", { name: "Applied correction" })).toBeVisible();
  await page.getByRole("textbox").fill("What was the tide at 04:00?");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.getByText("At 04:00 the gauge read 38 cm.", { exact: true })).toBeVisible();
  await page.getByRole("textbox").fill("Does the draft match?");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.getByText(/^The corrected draft matches/)).toBeVisible();
  const undo = page.getByRole("button", { name: "Undo correction" });
  await undo.press("Enter");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(apply).toBeFocused();
  await expect(page.getByText("The draft lists 61 cm at 06:00.", { exact: true })).toBeVisible();
  await expect(page.getByText("Correction undone", { exact: true })).toBeVisible();
});

test("a suggestion asks for one reading of the log", async ({ page }) => {
  await story(page, "workflows-research-workspace--overview");
  await page.getByRole("button", { name: "What was the depth at 05:00?" }).press("Enter");
  await expect(page.getByRole("textbox")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByText("At 05:00 the gauge read 25 cm.", { exact: true })).toBeVisible();
});

test("the contents follow the reader through the report", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 700 });
  await story(page, "workflows-research-workspace--overview");
  const current = page.getByRole("navigation", { name: "On this page" }).locator("[aria-current=location]");
  await expect(current).toHaveText("Gauge log");
  await page.getByRole("link", { name: "Gauge log", exact: true }).click();
  await expect(page.locator("#gauge")).toBeFocused();
  await expect(current).toHaveText("Gauge log");
  await page.mouse.move(640, 350);
  // Scroll as a reader does, until the page ends.
  await expect(async () => {
    await page.mouse.wheel(0, 600);
    await expect(current).toHaveText("Ask about the report", { timeout: 400 });
  }).toPass();
  // Its heading cannot reach the top, because the page has ended.
  await page.getByRole("link", { name: "Review", exact: true }).click();
  await expect(current).toHaveText("Review");
});

test("report reflows in forced colors with enlarged text", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
  await page.setViewportSize({ width: 360, height: 720 });
  await story(page, "workflows-research-workspace--overview");
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "150%";
  });
  const report = page.locator("#report");
  await expect(report).toBeVisible();
  await page.locator("#review").focus();
  await expect(page.locator("#review")).toBeFocused();
  await expect.poll(() => report.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
});

test("a real article drives reading progress to completion", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 720 });
  await story(page, "components-typography-and-reading-readingprogress--scroll-tracking");
  const progress = page.getByRole("progressbar", { name: "Survey progress" });
  await expect(progress).toHaveJSProperty("value", 0);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(progress).toHaveJSProperty("value", 100);
  await expect(progress).toBeInViewport();
});
