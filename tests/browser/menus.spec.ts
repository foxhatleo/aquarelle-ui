import { expect, test, type Locator } from "@playwright/test";

import { story } from "./story.js";

const id = "components-overlays-menu--folders";
async function center(target: Locator) {
  const box = (await target.boundingBox())!;
  return [box.x + box.width / 2, box.y + box.height / 2] as const;
}
test("a straight line to the last folder crosses the next submenu without opening it", async ({ page }) => {
  await page.clock.install();
  await story(page, id);
  await page.getByRole("button", { name: "More actions" }).click();
  const item = (name: string) => page.getByRole("menuitem", { name, exact: true });
  await item("Move to folder").hover();
  await expect(item("Tides")).toBeVisible();
  // Wait for a stable target without moving the pointer off the parent item.
  await item("Tides").scrollIntoViewIfNeeded();
  // The menu checks pointer speed and closes after a 40 ms pause. Give each step one frame
  // even if the runner stalls between mouse events.
  await page.clock.pauseAt(Date.now() + 60_000);
  const [x, y] = await center(item("Move to folder"));
  const [endX, endY] = await center(item("Tides"));
  await page.mouse.move(x, y);
  const steps = 6;
  for (let step = 1; step <= steps; step++) {
    await page.clock.runFor(16);
    await page.mouse.move(x + ((endX - x) * step) / steps, y + ((endY - y) * step) / steps);
  }
  await page.clock.resume();
  await expect(item("Tides")).toBeVisible();
  await expect(item("Copy link")).toBeHidden();
  await page.mouse.click(...(await center(item("Tides"))));
  await expect(item("Archive")).toBeHidden();
});

test.describe("on a touch screen", () => {
  test.skip(({ browserName }) => browserName === "firefox", "Playwright cannot emulate a phone in Firefox");
  test("an item beside an open submenu answers the first tap", async ({ baseURL, browser }) => {
    const context = await browser.newContext({
      baseURL: baseURL!,
      hasTouch: true,
      isMobile: true,
      viewport: { width: 390, height: 700 },
    });
    try {
      const page = await context.newPage();
      await story(page, id);
      await page.getByRole("button", { name: "More actions" }).tap();
      const item = (name: string) => page.getByRole("menuitem", { name, exact: true });
      await item("Move to folder").tap();
      await expect(item("Tides")).toBeVisible();
      await page.touchscreen.tap(...(await center(item("Share"))));
      await expect(item("Copy link")).toBeVisible();
      await expect(item("Tides")).toBeHidden();
      await page.touchscreen.tap(...(await center(item("Archive"))));
      await expect(item("Share")).toBeHidden();
    } finally {
      await context.close();
    }
  });
});
