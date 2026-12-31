import { expect, test, type Locator, type Page } from "@playwright/test";

import { contrast } from "../../packages/tokens/dist/index.js";

async function open(page: Page, slug: string, rtl = false, docs = false) {
  const id = "components-" + slug + (docs ? "--docs" : slug.includes("--") ? "" : "--playground");
  const globals = rtl ? "direction:rtl;appearance:dark;accent:plum" : "direction:ltr;appearance:light;accent:aqua";
  await page.goto(
    "/iframe.html?externalAudit=1&viewMode=" + (docs ? "docs" : "story") + "&id=" + id + "&globals=" + globals,
  );
  if (docs) await expect(page.locator(".guide-preview")).toBeVisible();
  else await expect(page.locator("#storybook-root")).toHaveAttribute("data-completed", id);
  await page.evaluate(() => document.fonts.ready);
}
async function rect(item: Locator) {
  await expect(item).toBeVisible();
  const box = await item.boundingBox();
  if (!box) throw Error("No rendered box");
  return { ...box, cx: box.x + box.width / 2, cy: box.y + box.height / 2 };
}
for (const rtl of [false, true]) {
  const direction = rtl ? "dark RTL" : "light LTR";
  test("badge stays attached in Docs and Playground in " + direction, async ({ page }) => {
    for (const docs of [true, false]) {
      await open(page, "data-display-indicator", rtl, docs);
      const sample = page.locator(docs ? ".guide-preview" : "#storybook-root");
      for (const width of [1060, 375]) {
        await page.setViewportSize({ width, height: 780 });
        const target = await rect(sample.getByText("NW", { exact: true }));
        const badge = await rect(sample.getByText("3", { exact: true }));
        expect(Math.abs(target.cx - badge.cx)).toBeLessThanOrEqual(target.width / 2);
        expect(rtl ? badge.cx < target.cx : badge.cx > target.cx).toBe(true);
        expect(badge.cy).toBeLessThan(target.cy);
        expect(badge.cy).toBeGreaterThanOrEqual(target.y);
      }
    }
  });
  test("compound controls align and respond in " + direction, async ({ page }) => {
    for (const [slug, button, before, after] of [
      ["actionicon--action-icon-group-section", "Zoom in", "100%", "110%"],
      ["button--button-group-section", "Next", "2 of 8", "3 of 8"],
    ] as const) {
      await open(page, "actions-" + slug, rtl);
      const value = page.getByText(before, { exact: true });
      const controls = page.getByRole("button");
      const label = await rect(value);
      const section = await rect(page.locator(".aq-group-value"));
      for (const part of await controls.all()) {
        const control = await rect(part);
        expect(section.height).toBe(control.height);
        expect(Math.abs(label.cy - control.cy)).toBeLessThanOrEqual(1);
      }
      await page.getByRole("button", { name: button, exact: true }).press("Space");
      await expect(page.getByText(after, { exact: true })).toBeVisible();
      await controls.first().click();
      await expect(value).toBeVisible();
    }
  });
  test("keyboard values fit the canvas and edits stay on the active thumb in " + direction, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 660 });
    for (const name of ["slider", "rangeslider"]) {
      await open(page, "inputs-" + name, rtl);
      const thumbs = page.getByRole("slider");
      await thumbs.first().press("End");
      const value = await rect(page.locator(".aq-slider-value").first());
      const caption = await rect(page.getByRole("status"));
      // The value floats over the caption, which keeps its usual distance to the track.
      expect((await rect(page.locator(".aq-slider"))).y - caption.y - caption.height).toBeCloseTo(8, 0);
      expect(value.y).toBeGreaterThanOrEqual(0);
      expect(value.y).toBeLessThan(caption.y + caption.height);
      const front = await page.evaluate(({ cx, cy }) => {
        const bubble = document.querySelector<HTMLElement>(".aq-slider-value")!;
        bubble.style.pointerEvents = "auto";
        return document.elementFromPoint(cx, cy) === bubble;
      }, value);
      expect(front).toBe(true);
      expect(value.x).toBeGreaterThanOrEqual(0);
      expect(value.x + value.width).toBeLessThanOrEqual(320);
      if (name === "rangeslider") {
        await thumbs.first().press("ArrowUp");
        await expect(thumbs.first()).toHaveAttribute("aria-valuenow", "48");
        await expect(thumbs.last()).toHaveAttribute("aria-valuenow", "58");
        await thumbs.last().press("Home");
        await expect(thumbs.last()).toHaveAttribute("aria-valuenow", "58");
      }
    }
  });
}
for (const rtl of [false, true])
  test("a portal notice stands in the end corner and returns focus in " + (rtl ? "RTL" : "LTR"), async ({ page }) => {
    for (const width of [320, 1000]) {
      await page.setViewportSize({ width, height: 600 });
      await open(page, "overlays-portal", rtl);
      const trigger = page.getByRole("button", { name: "Update tide table" });
      const notice = page.getByRole("complementary", { name: "Tide notice" });
      const dismiss = notice.getByRole("button", { name: "Dismiss" });
      await expect(notice).toBeHidden();
      await trigger.click();
      const box = await rect(notice);
      const [canvas, bottom] = await page.evaluate(() => [document.documentElement.clientWidth, window.innerHeight]);
      expect(rtl ? box.x : canvas! - box.x - box.width).toBeCloseTo(16, 0);
      expect(rtl ? canvas! - box.x - box.width : box.x).toBeGreaterThanOrEqual(16);
      expect(bottom! - box.y - box.height).toBeCloseTo(16, 0);
      await expect(dismiss).toBeFocused();
      await expect(dismiss).toHaveAccessibleDescription("Tide table updated");
      await page.keyboard.press("Escape");
      await expect(notice).toBeHidden();
      await expect(trigger).toBeFocused();
      await trigger.press("Enter");
      await dismiss.press("Enter");
      await expect(notice).toBeHidden();
      await expect(trigger).toBeFocused();
    }
  });
test("dismissal and recovery keep a visible focus target", async ({ page }) => {
  await open(page, "feedback-notificationqueue");
  await page.getByRole("button", { name: /^Dismiss/ }).press("Enter");
  const notices = page.getByRole("list", { name: "Survey updates" });
  await expect(notices).toBeFocused();
  await expect(notices).toContainText("No more updates");
  expect((await rect(notices)).height).toBeGreaterThan(20);
  await open(page, "accessibility-focustrap");
  await page.getByRole("button", { name: "Review" }).click();
  await expect(page.getByRole("status")).toContainText("contained");
  await page.getByRole("button", { name: "Release focus" }).press("Escape");
  await expect(page.getByRole("status")).toContainText("free");
});
test("dark keyboard options retain readable foreground and a separate selection cue", async ({ page }) => {
  for (const name of ["select", "multiselect", "autocomplete"]) {
    await open(page, "inputs-" + name, true);
    const field = page.getByRole("combobox");
    if (name === "autocomplete") await field.fill("N");
    await field.press("ArrowDown");
    const option = page.locator('[role="option"][data-combobox-selected]');
    await expect(option).toBeVisible();
    const [ink, surface] = await option.evaluate((el) => {
      function hex(color: string) {
        const match = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(color);
        if (!match) throw new Error("Expected an opaque option color, received " + color);
        return (
          "#" +
          match
            .slice(1)
            .map((n) => Number(n).toString(16).padStart(2, "0"))
            .join("")
        );
      }
      const style = getComputedStyle(el);
      return [hex(style.color), hex(style.backgroundColor)] as const;
    });
    expect(contrast(ink, surface)).toBeGreaterThanOrEqual(4.5);
    if (name === "multiselect") {
      const selected = page.getByRole("option", { name: "East Pier" });
      await expect(selected).toHaveAttribute("data-checked", /./);
      await expect(selected.locator("svg")).toHaveCSS("opacity", "1");
    }
  }
});
test("the first page and horizontal data stay readable under RTL", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await open(page, "data-display-datatable", true);
  await expect(page.getByText("Page 1 of 2")).toHaveCSS("direction", "ltr");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByText("West Bank")).toBeVisible();
  await open(page, "layout-scrollregion", true);
  const data = page.getByRole("region", { name: "Observation fields" });
  await expect(data).toHaveCSS("direction", "ltr");
  await data.focus();
  // Each engine scrolls a different distance per keystroke and may coalesce repeated events.
  const remaining = () => data.evaluate((el) => el.scrollWidth - el.clientWidth - el.scrollLeft);
  expect(await remaining()).toBeGreaterThan(0);
  await expect
    .poll(
      async () => {
        await data.press("ArrowRight", { delay: 50 });
        return remaining();
      },
      { intervals: [150], timeout: 8500 },
    )
    .toBeLessThan(2);
  await data.press("ArrowLeft", { delay: 50 });
  await expect.poll(remaining).toBeGreaterThan(2);
});

test("limits keep keyboard focus without accepting further changes", async ({ page }) => {
  await open(page, "actions-buttongroup");
  const next = page.getByRole("button", { name: "Continue" });
  await next.press("Enter");
  await next.press("Enter");
  await expect(next).toBeFocused();
  await expect(next).toBeDisabled();
  await page.keyboard.press("Space");
  await expect(page.getByRole("status")).toHaveText("Step 4 of 4");
  await open(page, "forms-savebar");
  const save = page.getByRole("button", { name: "Save changes" });
  await save.press("Enter");
  await expect(save).toBeFocused();
  await expect(save).toBeDisabled();
  await page.getByRole("textbox").fill("West Bank");
  await expect(save).toBeEnabled();
});

test("specimens preserve reading position and fragment focus", async ({ page }) => {
  await open(page, "typography-and-reading-readingprogress", true);
  await expect(page.getByRole("progressbar")).toHaveJSProperty("value", 48);
  await open(page, "navigation-tableofcontents", true);
  await page.getByRole("link", { name: /First visit/ }).press("Enter");
  await expect(page.getByRole("heading", { name: "First visit" })).toBeFocused();
});

test("rating has a usable target and retains keyboard selection", async ({ page }) => {
  await open(page, "inputs-rating", true);
  const star = page.getByRole("radio", { name: "4 out of 5" });
  const target = page.locator(`label[for="${await star.getAttribute("id")}"]`);
  const box = await rect(target);
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24);
  await star.press("Space");
  await expect(star).toBeChecked();
  await expect(target).toHaveCSS("outline-style", "solid");
});

test("Docs and Playground give the same live component the same text metrics", async ({ page }) => {
  for (const width of [375, 1060]) {
    await page.setViewportSize({ width, height: 800 });
    const metrics = [];
    for (const docs of [false, true]) {
      await open(page, "layout-box", width === 375, docs);
      const root = page.locator(docs ? ".guide-preview" : "#storybook-root");
      metrics.push(
        await root.getByText("Low tide at North Jetty", { exact: true }).evaluate((node) => {
          const style = getComputedStyle(node);
          return [style.fontSize, style.lineHeight, style.padding];
        }),
      );
      if (docs) {
        const inset = await root.evaluate((node) => getComputedStyle(node).paddingInlineStart);
        const links = page.locator(".guide-demo .guide-links");
        await expect(links).toHaveCSS("padding-inline-start", inset);
        expect(parseFloat(inset)).toBeGreaterThan(0);
      }
    }
    expect(metrics[1]).toEqual(metrics[0]);
  }
});

test("focused fields clear adjacent text when feedback wraps", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto(
    "/iframe.html?viewMode=story&externalAudit=1&id=patterns--fields&globals=appearance:dark;direction:rtl",
  );
  await expect(page.locator("#storybook-root")).toHaveAttribute("data-completed", "patterns--fields");
  await page.addStyleTag({ content: "html { font-size: 125% }" });
  await page.evaluate(() => document.fonts.ready);
  const reference = page.getByRole("textbox", { name: /Reference/ });
  await page.getByRole("button", { name: "Save reading" }).press("Enter");
  await expect(reference).toBeFocused();
  await expect(reference).toHaveAccessibleDescription(/NW-14/);
  const ring = await reference.evaluate((node) => {
    const style = getComputedStyle(node);
    return parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
  });
  expect(ring).toBeGreaterThan(0);
  const control = await rect(reference);
  const label = await rect(page.locator(".aq-field-label").filter({ hasText: "Reference" }));
  const error = page.locator(".aq-field-feedback");
  const feedback = await rect(error);
  expect(feedback.height).toBeGreaterThan(
    await error.evaluate((node) => parseFloat(getComputedStyle(node).lineHeight)),
  );
  expect(control.y - label.y - label.height).toBeGreaterThan(ring);
  expect(feedback.y - control.y - control.height).toBeGreaterThan(ring);
  await expect(page.locator(".aq-field-help")).toBeVisible();
  const notes = page.getByRole("textbox", { name: "Conditions" });
  await notes.focus();
  await expect(notes).toBeFocused();
  // Focusing the field can scroll the page. Read both edges in the same frame.
  const gap = await notes.evaluate((field) => {
    const hint = document.querySelector(".aq-field-help")!;
    return field.getBoundingClientRect().top - hint.getBoundingClientRect().bottom;
  });
  expect(gap).toBeGreaterThan(ring);
});
