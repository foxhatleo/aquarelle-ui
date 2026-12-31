import { readFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

import { story } from "./story.js";

test("Field inbox layout adapts to the viewport", async ({ page }) => {
  await story(page, "workflows-field-inbox--overview");
  const header = (await page.locator(".aq-page-head").boundingBox())!;
  expect((await page.locator(".aq-split").boundingBox())!.y - header.y - header.height).toBeCloseTo(12, 0);
  const width = async (selector: string) => (await page.locator(selector).first().boundingBox())!.width;
  for (const size of [1100, 523, 320]) {
    await page.setViewportSize({ width: size, height: 760 });
    expect(await width("[type=search]")).toBeCloseTo(await width(".aq-split .aq-nav-link"), 0);
    // On a narrow page the button of the navigation shares the row of the title.
    if (size > 700) continue;
    const [title, button] = [page.locator(".aq-page-head h2"), page.locator(".aq-mobile-menu button")];
    expect((await button.boundingBox())!.y).toBeLessThan((await title.boundingBox())!.y + 36);
  }
});

test("Field inbox supports keyboard selection and resizing in both directions", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await story(page, "workflows-field-inbox--overview");
  const bar = page.getByRole("separator", { name: "Notes width" });
  await expect(bar).toBeHidden();
  await page.setViewportSize({ width: 1280, height: 760 });
  await expect(bar).toBeVisible();
  const note = page.getByRole("button", { name: "Salt Marsh" });
  await note.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Back to list" })).toBeHidden();
  await expect(note).toBeFocused();
  await bar.focus();
  await page.keyboard.press("ArrowRight");
  await expect(bar).toHaveAttribute("aria-valuenow", "44");
  await bar.evaluate((el) => el.setAttribute("dir", "rtl"));
  await bar.press("ArrowRight");
  await expect(bar).toHaveAttribute("aria-valuenow", "42");
});

test("Field inbox opens commands outside search and exposes navigation after narrowing", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 760 });
  await story(page, "workflows-field-inbox--overview");
  const bar = page.getByRole("separator", { name: "Notes width" });
  await page.getByRole("searchbox").press("Control+k");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Commands" }).click();
  await expect(page.getByRole("dialog", { name: "Commands" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await bar.focus();
  await page.keyboard.press("Control+k");
  const input = page.getByRole("combobox", { name: "Find a note or action" });
  await input.fill("Pier");
  await input.press("Enter");
  await expect(page.getByRole("button", { name: "South Pier" })).toHaveAttribute("aria-pressed", "true");
  await page.setViewportSize({ width: 320, height: 700 });
  await expect(bar).toBeHidden();
  await page.getByRole("button", { name: "Navigation", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Navigation" })).toBeVisible();
  await page.keyboard.press("Escape");
});

test("a compact inbox always exposes the filter or a focused route back", async ({ page }) => {
  await story(page, "workflows-field-inbox--overview");
  const note = page.getByRole("button", { name: /Salt Marsh/ });
  await note.press("Enter");
  const search = page.getByRole("searchbox");
  await search.fill("zzzz");
  await page.setViewportSize({ width: 360, height: 740 });
  await expect(search).toBeFocused();
  await page.getByRole("button", { name: "Clear search" }).press("Enter");
  await note.press("Control+k");
  const find = page.getByRole("combobox", { name: "Find a note or action" });
  await find.fill("Jetty");
  await find.press("Enter");
  await expect(page.getByRole("dialog")).toBeHidden();
  const back = page.getByRole("button", { name: "Back to list" });
  await expect(back).toBeFocused();
  await back.press("Enter");
  await expect(page.getByRole("button", { name: /North Jetty/ })).toBeFocused();
  // The same from the button, which would otherwise take focus back after the command.
  await page.getByRole("button", { name: "Commands" }).click();
  await page.getByRole("option", { name: "Go to Nesting lapwings" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.waitForTimeout(100);
  await expect(back).toBeFocused();
});

test("the inbox names its folder, and an open note takes the place of the header on a narrow page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await story(page, "workflows-field-inbox--overview");
  await page.getByRole("button", { name: "Navigation", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Equipment" }).click();
  const folder = page.getByRole("heading", { name: "Equipment" });
  await expect(folder).toBeVisible();
  const row = page.getByRole("button", { name: /Replacement sensor/ });
  await expect(row).toContainText("South Pier, 8 March");
  await row.press("Enter");
  const back = page.getByRole("button", { name: "Back to list" });
  await expect(back).toBeFocused();
  await expect(folder).toBeHidden();
  await expect(page.getByRole("button", { name: "Commands" })).toBeHidden();
  // The shortcut still works without its button.
  await back.press("Control+k");
  await expect(page.getByRole("combobox", { name: "Find a note or action" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(back).toBeFocused();
  await back.press("Enter");
  await expect(row).toBeFocused();
  await expect(folder).toBeVisible();
});

test("the palette finds a note by its subject or station, and an action by its verb", async ({ page }) => {
  await story(page, "workflows-field-inbox--overview");
  await page.getByRole("button", { name: "Commands" }).click();
  const find = page.getByRole("combobox", { name: "Find a note or action" });
  const options = page.getByRole("option");
  await find.fill("Salt");
  await expect(options).toHaveText(["Go to Nesting lapwings"]);
  await find.fill("archive lapwings");
  await expect(options).toHaveText(["Archive Nesting lapwings"]);
  await find.fill("herons");
  await expect(page.getByText("No matching notes or actions", { exact: true })).toBeVisible();
  await find.fill("lapwing");
  await expect(options).toHaveText(["Go to Nesting lapwings", "Archive Nesting lapwings"]);
  await find.press("Enter");
  await expect(page.getByRole("heading", { name: "Nesting lapwings" })).toBeVisible();
});

test("an archived note leaves the list, passes focus on and comes back with Undo", async ({ page }) => {
  await story(page, "workflows-field-inbox--overview");
  const row = (name: RegExp) => page.getByRole("button", { name });
  const notices = page.getByRole("list", { name: "Archived notes" });
  await page.getByRole("button", { name: "Archive note" }).press("Enter");
  await expect(notices.getByText("A falling tide archived", { exact: true })).toBeVisible();
  await expect(row(/^A falling tide/)).toHaveCount(0);
  await expect(page.getByText("2 field notes", { exact: true })).toBeVisible();
  await expect(row(/^Nesting lapwings/)).toBeFocused();
  await expect(page.getByRole("heading", { name: "Nesting lapwings" })).toBeVisible();
  // The same from the palette, with the last note of the list open.
  await row(/^Replacement sensor/).press("Enter");
  await page.keyboard.press("Control+k");
  await page.getByRole("combobox").fill("archive replacement");
  await page.getByRole("combobox").press("Enter");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(row(/^Nesting lapwings/)).toBeFocused();
  await notices.getByRole("button", { name: "Undo" }).first().press("Enter");
  await expect(row(/^A falling tide/)).toBeFocused();
  await expect(row(/^A falling tide/)).toHaveAttribute("aria-pressed", "true");
  await expect(row(/^Replacement sensor/)).toHaveCount(0);
});

test("the notice about an archived note leaves the focused row clear on a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await story(page, "workflows-field-inbox--overview");
  const notices = page.getByRole("list", { name: "Archived notes" });
  for (const [name, next] of [
    ["A falling tide", "Nesting lapwings"],
    ["Nesting lapwings", "Replacement sensor"],
  ] as const) {
    await page.getByRole("button", { name: new RegExp("^" + name) }).press("Enter");
    await page.getByRole("button", { name: "Archive note" }).press("Enter");
    await expect(notices.getByText(name + " archived", { exact: true })).toBeVisible();
    const row = page.getByRole("button", { name: new RegExp("^" + next) });
    await expect(row).toBeFocused();
    const [focused, notice] = [(await row.boundingBox())!, (await notices.boundingBox())!];
    expect(focused.y).toBeGreaterThanOrEqual(0);
    expect(focused.y + focused.height).toBeLessThanOrEqual(notice.y);
  }
});

test("an emptied folder says so instead of blaming a search", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await story(page, "workflows-field-inbox--overview");
  await page.getByRole("button", { name: "Navigation", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Equipment" }).click();
  await page.getByRole("button", { name: /Replacement sensor/ }).press("Enter");
  await page.getByRole("button", { name: "Archive note" }).press("Enter");
  await expect(page.getByText("No notes in Equipment.", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Clear search" })).toHaveCount(0);
  await expect(page.getByRole("searchbox")).toBeFocused();
  await expect(page.getByRole("button", { name: "Back to list" })).toHaveCount(0);
  await page.getByRole("searchbox").fill("tide");
  await expect(page.getByText("No notes match this search.", { exact: true })).toBeVisible();
  // Undo shows the note again, whatever the reader looks at by then.
  await page.getByRole("button", { name: "Undo" }).press("Enter");
  await expect(page.getByRole("button", { name: /^Replacement sensor/ })).toBeFocused();
  await expect(page.getByText("1 field note", { exact: true })).toBeVisible();
});

test("splitter limits reflect usable space in both panes", async ({ page }) => {
  await page.setViewportSize({ width: 925, height: 760 });
  await story(page, "workflows-field-inbox--overview");
  const bar = page.getByRole("separator");
  for (const [key, attribute] of [
    ["Home", "aria-valuemin"],
    ["End", "aria-valuemax"],
  ] as const) {
    await bar.press(key);
    await expect(bar).toHaveAttribute("aria-valuenow", (await bar.getAttribute(attribute))!);
    for (const pane of await page.locator(".aq-split > div:not([role])").all()) {
      // About 28 characters of 14px text.
      expect(await pane.evaluate((el) => el.clientWidth)).toBeGreaterThanOrEqual(196);
    }
  }
  await page.setViewportSize({ width: 360, height: 760 });
  await expect(bar).toBeHidden();
  await expect(page.locator(".aq-split")).toBeFocused();
});

test("the splitter follows the pointer from where it was taken", async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 760 });
  await story(page, "components-layout-splitview--playground");
  const bar = page.getByRole("separator");
  const box = (await bar.boundingBox())!;
  const [x, y] = [box.x + 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (const distance of [1, 2, 3, 20, 40]) {
    await page.mouse.move(x + distance, y);
    await expect.poll(async () => Math.abs((await bar.boundingBox())!.x - box.x - distance)).toBeLessThanOrEqual(1);
  }
  await page.mouse.up();
  await page.mouse.move(x, y);
  expect((await bar.boundingBox())!.x).toBeGreaterThan(box.x + 38);
  await expect(bar).toHaveAttribute("aria-valuenow", /^\d+$/);
});

test("two clicks resize without activating the control under the pointer", async ({ page }) => {
  await story(page, "workflows-field-inbox--overview");
  const bar = page.getByRole("separator", { name: "Notes width" });
  const box = (await bar.boundingBox())!;
  const input = page.getByRole("searchbox").first();
  const field = (await input.boundingBox())!;
  await bar.click();
  await expect(bar).toHaveAttribute("data-placing");
  // Mouse clicks report whole CSS pixels even when the input has a fractional width.
  const x = Math.round(field.x + field.width * 0.8);
  const y = field.y + field.height / 2;
  await page.mouse.move(x, y);
  await expect(bar).toHaveAttribute("aria-valuenow", "42");
  await page.mouse.click(x, y);
  await expect(input).not.toBeFocused();
  await expect(bar).not.toHaveAttribute("data-placing");
  const moved = (await bar.boundingBox())!;
  expect(moved.x).toBeLessThan(box.x);
  expect(moved.x + moved.width / 2).toBeCloseTo(x, 0);
  await bar.dblclick();
  await expect(bar).toHaveAttribute("aria-valuenow", "42");
  await expect(bar).not.toHaveAttribute("data-placing");
});

test("two taps place the divider on a tablet", async ({ browser, browserName }) => {
  test.skip(browserName !== "chromium", "Only Chromium emulates a touch screen.");
  const viewport = { width: 1000, height: 760 };
  const context = await browser.newContext({ viewport, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  const tablet = await context.newPage();
  await story(tablet, "workflows-field-inbox--overview");
  const bar = tablet.getByRole("separator");
  const box = (await bar.boundingBox())!;
  expect(box.width).toBe(44);
  await bar.tap();
  await expect(bar).toHaveAttribute("data-placing");
  const x = Math.round(box.x + box.width / 2 + 70);
  await tablet.touchscreen.tap(x, box.y + 30);
  await expect(bar).not.toHaveAttribute("data-placing");
  expect((await bar.boundingBox())!.x + box.width / 2).toBeCloseTo(x, 0);
  await context.close();
});

test("a full-page shell fills the window without scrolling it", async ({ page }) => {
  for (const width of [1000, 375]) {
    await page.setViewportSize({ width, height: 760 });
    await story(page, "components-layout-appshell--full-page");
    expect(await page.locator(".aq-shell").boundingBox()).toEqual({ x: 0, y: 0, width, height: 760 });
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(760);
  }
});

test("a narrow page shows its navigation when scripts are off", async ({ page, browser }) => {
  await story(page, "components-layout-appshell--playground");
  const styles = ["styles", "features"].map((name) => readFileSync(`packages/react/dist/${name}.css`, "utf8"));
  const markup = await page.locator(".aq-shell").evaluate((shell) => shell.outerHTML);
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 700 } });
  const plain = await context.newPage();
  await plain.setContent(`<!doctype html><style>${styles.join("</style><style>")}</style><main>${markup}</main>`);
  await expect(plain.getByRole("navigation").getByText("North Jetty")).toBeVisible();
  await expect(plain.locator(".aq-mobile-menu")).toBeHidden();
  await context.close();
});

test("the review queue returns focus to the clicked action", async ({ page }) => {
  await story(page, "examples--review-queue");
  const dialog = page.getByRole("dialog");
  const review = page.getByRole("button", { name: "Review Wintering birds" });
  await review.click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(review).toBeFocused();
  await review.click();
  await dialog.getByRole("button", { name: "Approve", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("button", { name: "View Wintering birds" })).toBeFocused();
});
