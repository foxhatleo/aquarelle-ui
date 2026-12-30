import { devices, expect, test as base, type Page } from "@playwright/test";

import { story } from "./story.js";

const { defaultBrowserType: _, ...phone } = devices["Pixel 7"];
const test = base.extend({
  // The options of the phone make a browser context answer to pointer: coarse.
  page: async ({ browser, baseURL }, provide) => {
    const context = await browser.newContext({
      ...phone,
      baseURL: baseURL!,
      viewport: { width: 375, height: 800 },
      reducedMotion: "reduce",
    });
    await provide(await context.newPage());
    await context.close();
  },
});
test.skip(({ browserName }) => browserName !== "chromium", "The phone is an emulated Chromium");

/**
 * Name every control that answers taps in an area lower or narrower than 44 pixels. This tries the points around it,
 * so it counts an area that is larger than the control and notices a neighbour that covers a part of it.
 */
const small = (page: Page) =>
  page.evaluate(() => {
    const selector =
      "a[href], button, input:not([type=hidden]), select, textarea, summary, [role=option], td[tabindex], " +
      "[role^=menuitem], [role=slider], [role=separator][tabindex]";
    // Links in a sentence, and the notes of the catalog below an example.
    const exempt = "a.aq-anchor:not(.aq-crumb), .aq-prose a, details:not([class*=aq-], .aq-prose *) > summary";
    const found: string[] = [];
    for (const element of Array.from(document.querySelectorAll<HTMLInputElement>(selector))) {
      if (element.matches(exempt) || element.disabled || element.closest("[inert], [aria-hidden=true]")) continue;
      element.scrollIntoView({ block: "center" });
      const label = element.labels?.[0];
      // The whole box of a field leads to its input. A native choice without a size of its own has a label.
      const field = element.matches("input, textarea") ? element.closest(".aq-input") : null;
      const shown = [field ?? element, label].find((part) => (part?.getBoundingClientRect().height ?? 0) > 1);
      if (!shown) continue;
      const box = shown.getBoundingClientRect();
      const answers = (x: number, y: number) => {
        const hit = document.elementFromPoint(x, y);
        return !!hit && (shown.contains(hit) || element.contains(hit) || hit.closest("label")?.control === element);
      };
      const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
      const reach = (dx: number, dy: number) => {
        let length = 0;
        // An area can lie to one side of its control.
        while (length < 44 && answers(x + dx * (length + 0.5), y + dy * (length + 0.5))) length += 0.5;
        return length;
      };
      const size = [reach(-1, 0) + reach(1, 0), reach(0, -1) + reach(0, 1)];
      // Something in front of the control takes every tap.
      if (Math.max(...size) === 0) continue;
      // A button in a field leaves out its edge. The cross of a chosen value is inside a field and beside others.
      const least = element.closest(".aq-pill")
        ? 24
        : element.closest(".aq-input-wrapper, .aq-upload-picker")
          ? 42
          : 44;
      if (Math.min(...size) < least - 0.5)
        found.push(`${element.ariaLabel || label?.textContent || element.textContent} ${size.join("x")}`);
    }
    return found;
  });

// What to tap first, for parts that are not on the page from the start.
const steps: Record<string, string> = {
  "actions-copybutton": "button",
  "feedback-confirmdialog": "button",
  "inputs-colorinput": "input",
  "inputs-combobox": "button",
  "inputs-datefield": "button",
  "inputs-daterange": "button",
  "inputs-multiselect": ".aq-input",
  "inputs-select": "input",
  "navigation-commandpalette": "button",
  "overlays-drawer": "button",
  "overlays-menu": "button",
  "overlays-modal": "button",
  "overlays-popover": "button",
};
const more = [
  "components-conversation-chatmessage--citation",
  "components-conversation-chatmessage--files",
  "components-conversation-composer--failed",
  "components-conversation-transcript--failed",
  "components-conversation-chatmessage--tool-outcomes",
  "components-feedback-notificationqueue--actionable",
  "components-inputs-colorinput--dialog-with-opacity",
  "components-inputs-colorinput--dialog-with-swatches",
  "components-inputs-colorinput--open",
  "components-inputs-radio--radio-card",
  "components-navigation-breadcrumbs--long-trail",
  "examples--article",
  "patterns--article-elements",
];

test("every control answers taps in an area of 44 pixels", async ({ page, request }) => {
  test.setTimeout(90000);
  const { entries } = await (await request.get("/index.json")).json();
  const ids = [...Object.keys(entries).filter((id) => /^components-.*--playground$/.test(id)), ...more];
  expect(ids.length).toBeGreaterThan(80);
  const failures: string[] = [];
  // UnstyledButton has no look on purpose.
  const queue = ids.filter((id) => !id.includes("unstyledbutton"));
  const work = async (tab: Page) => {
    for (let id = queue.pop(); id; id = queue.pop()) {
      await story(tab, id);
      const note = (names: string[]) => failures.push(...names.map((name) => `${id}: ${name}`));
      note(await small(tab));
      const step = steps[id.replace(/^components-|--playground$/g, "")];
      if (!step) continue;
      await tab.locator("#storybook-root").locator(step).first().tap();
      note(await small(tab));
    }
  };
  await Promise.all([page, ...(await Promise.all([1, 2, 3].map(() => page.context().newPage())))].map(work));
  expect(failures).toEqual([]);
});

test("the controls of a conversation are as large at every stage", async ({ page }) => {
  await story(page, "workflows-ai-conversation--overview");
  const message = page.getByRole("textbox", { name: "Message" });
  await message.fill("Exclude the shallow stations");
  await page.getByRole("button", { name: "Send", exact: true }).tap();
  await expect(page.getByRole("button", { name: /^Approve/ })).toBeVisible();
  expect(await small(page)).toEqual([]);
  await page.getByRole("button", { name: /^Deny/ }).tap();
  await page.getByRole("button", { name: /^Edit/ }).tap();
  await expect(page.getByRole("button", { name: "Cancel" })).toBeVisible();
  expect(await small(page)).toEqual([]);
});

test("a rating of ten stars fits the screen, and a narrow number field shows its value", async ({ page }) => {
  await page.goto("/iframe.html?viewMode=story&id=components-inputs-rating--playground&args=count:10");
  await expect(page.getByRole("radio", { name: "10 out of 10" })).toBeAttached();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  // A finger is matched to a star by its place in the row.
  await page.locator("#storybook-root label").nth(9).tap();
  await expect(page.getByRole("radio", { name: "9 out of 10" })).toHaveAttribute("data-active", "true");
  await page.goto(
    "/iframe.html?viewMode=story&id=components-inputs-numberinput--playground&args=hideControls:!false;w:90",
  );
  const [text, steppers] = [page.locator("input.aq-number"), page.locator(".aq-step-controls")];
  await expect(steppers).toBeVisible();
  const room = await text.evaluate((input: HTMLInputElement) => {
    const { paddingLeft, paddingRight } = getComputedStyle(input);
    return input.offsetWidth - parseFloat(paddingLeft) - parseFloat(paddingRight);
  });
  expect(room).toBeGreaterThan(40);
});

test("cells, page buttons and stacked options stay as large on the narrowest phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const [id, args, control, count] of [
    ["inputs-pininput", "length:6", "input", 6],
    ["inputs-segmentedcontrol", "orientation:vertical", "label", 3],
    ["navigation-pagination", "withEdges:!true;total:120", "button", 4],
    ["navigation-stepper", "orientation:vertical", "button", 2],
  ] as const) {
    await page.goto(`/iframe.html?viewMode=story&id=components-${id}--playground&args=${args}`);
    await expect(page.locator(`#storybook-root ${control}:visible`), id).toHaveCount(count);
    expect.soft(await small(page), id).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), id).toBe(320);
  }
});

test("files waiting for an upload have large buttons", async ({ page }) => {
  await story(page, "components-forms-uploadqueue--playground");
  await page
    .locator("input[type=file]")
    .setInputFiles({ name: "notes.csv", mimeType: "text/csv", buffer: Buffer.from("1") });
  await expect(page.getByText("notes.csv").first()).toBeVisible();
  expect(await small(page)).toEqual([]);
});

test("a split has a full divider touch target on a tablet", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 700 });
  await story(page, "components-layout-splitview--playground");
  await expect(page.getByRole("separator", { name: "Station list width" })).toBeVisible();
  expect(await small(page)).toEqual([]);
});

test("Safari has no reason to zoom, because fields use text of 16 pixels", async ({ page }) => {
  for (const id of ["patterns--fields", "patterns--choices", "examples--sign-in", "examples--review-queue"]) {
    await story(page, id);
    const sizes = await page
      .locator("#storybook-root :is(input, textarea, select):not([type=radio], [type=checkbox], [type=hidden])")
      .evaluateAll((fields) => fields.map((field) => parseFloat(getComputedStyle(field).fontSize)));
    expect(sizes.length).toBeGreaterThan(0);
    for (const size of sizes) expect(size, id).toBeGreaterThanOrEqual(16);
  }
  // Nobody types into a choice, so its label stays as large as other text.
  await story(page, "patterns--fields");
  await expect(page.getByText("Survey team", { exact: true })).toHaveCSS("font-size", "14px");
});

test("an application can keep its own height on touch", async ({ page }) => {
  await story(page, "patterns--fields");
  const save = page.getByRole("button", { name: "Save reading" });
  await expect(save).toHaveCSS("height", "44px");
  await page.addStyleTag({ content: ":root { --aq-control-sm: 2.25rem }" });
  await expect(save).toHaveCSS("height", "36px");
  await expect(page.getByLabel("Station name")).toHaveCSS("height", "36px");
});
