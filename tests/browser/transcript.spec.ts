import { expect, test } from "@playwright/test";

import { story } from "./story.js";

// The default 52dvh viewport is 395.2 CSS pixels tall. Firefox can scroll in fractions of a pixel.
test.use({ deviceScaleFactor: 3, viewport: { width: 390, height: 760 } });

test("a collapsing preview at a fractional height keeps following on release", async ({ page }) => {
  await story(page, "components-conversation-transcript--decision");
  const transcript = page.locator(".aq-transcript");
  const gap = () => transcript.evaluate((node) => node.scrollHeight - node.clientHeight - node.scrollTop);
  const decision = page.getByRole("button", { name: "Show preview" });
  await decision.focus();
  const top = () => decision.evaluate((node) => node.getBoundingClientRect().top);
  const before = await top();
  // Simulate an asynchronous collapse below the choice. Allow queued scroll events to reach the transcript.
  await page.getByText("12 readings ready for review.").evaluate(async (node) => {
    node.setAttribute("hidden", "");
    for (let i = 0; i < 8; i++) await new Promise(requestAnimationFrame);
  });
  const drift = Math.abs((await top()) - before);
  await page.keyboard.press("Enter");
  await expect.poll(gap).toBeGreaterThan(100);
  await page.getByRole("button", { name: "Finish review" }).click();
  await expect.poll(gap).toBeLessThan(3);
  expect(drift).toBeLessThanOrEqual(1);
});
