import { expect, test, type Locator, type Page } from "@playwright/test";

import { story } from "./story.js";

const rect = async (item: Locator) => (await item.boundingBox())!;
const box = (page: Page) => page.locator(".aq-date-box");
const panel = (page: Page) => page.getByRole("dialog", { name: /Calendar$/ });
/** A day in its own month. The days around it repeat those of its neighbours. */
const day = (page: Page, name: string) => page.locator(`td[tabindex][aria-label$="${name}"]`);

for (const [width, months] of [
  [1100, 2],
  [523, 2],
  [320, 1],
] as const)
  test(`the calendar of a period hangs from its box at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await story(page, "components-inputs-daterange--playground");
    await page.getByRole("button", { name: "Calendar" }).click();
    await expect(panel(page).getByRole("grid")).toHaveCount(months);
    const [field, open] = [await rect(box(page)), await rect(panel(page))];
    expect(Math.abs(open.x - field.x)).toBeLessThanOrEqual(1);
    expect(open.y).toBeGreaterThan(field.y + field.height);
    expect(open.x + open.width).toBeLessThanOrEqual(width);
    const cell = await rect(day(page, "March 16, 2027"));
    expect([Math.round(cell.width), Math.round(cell.height)]).toEqual([32, 32]);
    await expect(panel(page)).toHaveCSS("font-size", "14px");
    // Every page is as high, so the arrows stay under the pointer.
    await page.getByRole("button", { name: "Next month" }).click();
    expect((await rect(panel(page))).height).toBe(open.height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });

test("the days of a period form one bar with rounded ends", async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 800 });
  await story(page, "components-inputs-daterange--playground");
  await page.getByRole("button", { name: "Calendar" }).click();
  await day(page, "March 17, 2027").click();
  await day(page, "March 19, 2027").hover();
  const look = (name: string) =>
    day(page, name).evaluate((cell) => {
      const { backgroundColor, borderStartStartRadius, borderStartEndRadius } = getComputedStyle(cell);
      return [backgroundColor, borderStartStartRadius, borderStartEndRadius];
    });
  const [first, middle, last, after] = await Promise.all([17, 18, 19, 20].map((date) => look(`March ${date}, 2027`)));
  expect(new Set([first![0], middle![0], last![0]]).size).toBe(1);
  expect(after![0]).not.toBe(middle![0]);
  expect([first, middle, last].map((cell) => cell!.slice(1))).toEqual([
    ["8px", "0px"],
    ["0px", "0px"],
    ["0px", "8px"],
  ]);
});

test("a choice of a year scrolls its list and not the page", async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 480 });
  await story(page, "components-inputs-datefield--playground");
  await page.getByRole("button", { name: "Calendar" }).click();
  await page.getByRole("button", { name: "2027", exact: true }).click();
  await expect(page.getByRole("option", { name: "2027" })).toBeFocused();
  await expect(page.getByRole("option", { name: "2027" })).toBeInViewport();
  await page.keyboard.press("Home");
  await expect(page.getByRole("option").first()).toBeInViewport();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("a contrast theme shows the chosen days and the part that is typed", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "Only Chromium simulates forced colors");
  await page.emulateMedia({ forcedColors: "active" });
  await story(page, "components-inputs-daterange--playground");
  const month = page.getByRole("spinbutton", { name: "From month" });
  await month.focus();
  const fill = (item: Locator) => item.evaluate((element) => getComputedStyle(element).backgroundColor);
  const highlight = await fill(month);
  expect(highlight).not.toBe(await fill(page.getByRole("spinbutton", { name: "From day" })));
  await page.keyboard.press("Alt+ArrowDown");
  expect(await fill(day(page, "March 13, 2027").locator("span"))).toBe(highlight);
  await expect(day(page, "March 14, 2027").locator("span")).toHaveCSS("border-top-style", "solid");
  await expect(day(page, "March 16, 2027").locator("span")).toHaveCSS("border-top-style", "none");
});

test("an Arabic screen reads its dates and its calendar from the right", async ({ page }) => {
  await story(page, "workflows-localized-records--arabic");
  await page.getByRole("button", { name: "التقويم" }).click();
  const calendar = page.getByRole("dialog", { name: /التقويم$/ });
  await expect(calendar).toBeVisible();
  const [field, open] = [await rect(box(page)), await rect(calendar)];
  expect(Math.abs(open.x + open.width - field.x - field.width)).toBeLessThanOrEqual(1);
  // The week begins on Saturday, at the right.
  const first = calendar.getByRole("columnheader").first();
  await expect(first).toHaveAccessibleName("السبت");
  expect((await rect(first)).x).toBeGreaterThan((await rect(calendar.getByRole("columnheader").nth(1))).x);
  await expect(page.locator("td[data-autofocus]")).toBeFocused();
  const before = await page.locator("td:focus").getAttribute("aria-label");
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator("td:focus")).not.toHaveAttribute("aria-label", before!);
  await expect(page.locator("td:focus")).toHaveText(/^(15|١٥)$/);
});

test("a date can be typed when the calendar does not load", async ({ page }) => {
  await page.route(/calendar-popover/, (route) => route.abort());
  await story(page, "components-inputs-datefield--playground");
  const button = page.getByRole("button", { name: "Calendar" });
  await button.click();
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await expect(panel(page)).toHaveCount(0);
  await page.getByRole("spinbutton", { name: "Observation date day" }).fill("21");
  await expect(button).toHaveAccessibleDescription("Sunday, March 21, 2027");
});

test("a page loads the calendar only for a reader who reaches for it", async ({ page }) => {
  const loaded: string[] = [];
  page.on("request", (request) => /calendar-popover/.test(request.url()) && loaded.push(request.url()));
  await story(page, "components-inputs-datefield--playground");
  await page.waitForLoadState("networkidle");
  expect(loaded).toEqual([]);
  await page.getByRole("spinbutton", { name: "Observation date day" }).focus();
  await expect.poll(() => loaded.length).toBe(1);
});
