import { readFile } from "node:fs/promises";

import { expect, test, type Page } from "@playwright/test";

import { story } from "./story.js";

test("a reader can correct and reset the form with a read-only sample", async ({ page }) => {
  await story(page, "patterns--fields");
  const field = page.getByRole("textbox", { name: /Reference/ });
  const sample = page.getByRole("textbox", { name: /Sample/ });
  await expect(sample).toHaveJSProperty("readOnly", true);
  const save = page.getByRole("button", { name: "Save reading" });
  await save.click();
  await expect(field).toBeFocused();
  await expect(field).toHaveAccessibleDescription(/NW-14/);
  await field.fill("NW-14");
  await expect(field).not.toHaveAttribute("aria-invalid", "true");
  await field.press("Enter");
  await expect(page.getByRole("status").getByText("Reading saved.", { exact: true })).toBeVisible();
  const reset = page.getByRole("button", { name: "Reset" });
  await reset.press("Enter");
  await expect(reset).toBeFocused();
  await expect(field).toHaveValue("N-1");
  await expect(page.getByRole("status")).toBeEmpty();
});

test("mobile queue separates totals from matches and updates approvals", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 760 });
  await story(page, "examples--no-results");
  await expect(page.getByText("4 records in total, 3 pending and 1 approved", { exact: true })).toBeVisible();
  await expect(page.getByText("0 matching records", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await page.getByRole("searchbox").fill("Wintering");
  await expect(page.getByText("1 matching record", { exact: true })).toBeVisible();
  const review = page.getByRole("button", { name: "Review Wintering birds" });
  await expect(review).toBeInViewport();
  await review.press("Enter");
  await page.getByRole("button", { name: "Approve", exact: true }).click();
  await expect(page.getByText("4 records in total, 2 pending and 2 approved", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "View Wintering birds" })).toBeFocused();
});

test("inbox filters update the reading pane and keep a route back to the list", async ({ page }) => {
  await story(page, "workflows-field-inbox--overview");
  await page.getByRole("button", { name: "Equipment" }).click();
  await expect(page.getByRole("heading", { name: "Replacement sensor" })).toBeVisible();
  await page.getByRole("searchbox").fill("missing");
  await expect(page.getByRole("heading", { name: "Replacement sensor" })).toHaveCount(0);
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(page.getByRole("searchbox")).toBeFocused();
  await expect(page.getByRole("button", { name: "Back to list" })).toBeHidden();
  const item = page.getByRole("button", { name: /South Pier/ });
  await item.press("Enter");
  await expect(item).toBeFocused();
  await page
    .getByText(/Components used/)
    .first()
    .click();
  await expect(page.getByRole("link", { name: "SplitView" })).toHaveAttribute("href", /splitview--docs/);
});

test("tide measurements stay visible alongside the copyable correction", async ({ page }) => {
  await story(page, "workflows-research-workspace--overview");
  for (const [time, depth] of [
    ["04:00", "38 cm"],
    ["05:00", "25 cm"],
    ["06:00", "16 cm"],
  ] as const) {
    const figure = page.getByRole("figure");
    await expect(figure.getByText(time, { exact: true })).toBeVisible();
    await expect(figure.getByText(depth, { exact: true })).toBeVisible();
  }
  await expect(page.getByRole("button", { name: "Copy changes" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Wrap lines" })).toHaveCount(0);
});

test("the other examples agree with the tide log of 16 March", async ({ page }) => {
  await story(page, "patterns--actions");
  await page.getByRole("button", { name: "Read field notes" }).click();
  await expect(page.getByText("Low water uncovered the lower walkway at 06:00.", { exact: true })).toBeVisible();
  await story(page, "patterns--fields");
  await expect(page.getByLabel("Depth (cm)")).toHaveValue("16");
  await story(page, "workflows-motion-and-feedback--overview");
  await expect(page.getByText("Low water at North Jetty", { exact: true })).toBeVisible();
  await expect(page.getByText("The bottom step was clear at dawn on 16 March.", { exact: true })).toBeVisible();
  await story(page, "workflows-code-and-changes--overview");
  await page.getByRole("tab", { name: "survey.csv" }).click();
  await expect(page.getByText(/16,2027-03-16T06:00:00Z/).first()).toBeVisible();
});

test("narrow inbox switches panes and restores focus to the selected note", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await story(page, "workflows-field-inbox--overview");
  const note = page.getByRole("button", { name: /Salt Marsh/ });
  const back = page.getByRole("button", { name: "Back to list" });
  await expect(back).toBeHidden();
  const title = page.getByRole("heading", { name: "Nesting lapwings" });
  const header = page.getByRole("heading", { name: "March notes" });
  const edge = await header.evaluate((el) => el.getBoundingClientRect().left);
  await note.press("Enter");
  await expect(note).toBeHidden();
  await expect(back).toBeFocused();
  await expect(title).toBeVisible();
  await expect(header).toBeHidden();
  for (const element of [back, title]) {
    expect(await element.evaluate((el) => el.getBoundingClientRect().left)).toBeCloseTo(edge);
  }
  await back.press("Enter");
  await expect(note).toBeFocused();
  await expect(back).toBeHidden();
});

test("a palette row can be selected by swatch or keyboard", async ({ page }) => {
  await story(page, "foundations--color");
  const rose = page.getByRole("button", { name: /^rose$/i });
  await rose.locator(".swatch").nth(3).click();
  await expect(rose).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("heading", { name: "Rose tokens" })).toBeVisible();
  await page.getByRole("button", { name: /^jade$/i }).press("Enter");
  await expect(rose).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("radio", { name: "Light" }).press("ArrowRight");
  await expect(page.getByRole("radio", { name: "Dark" })).toBeChecked();
  await expect(page.getByRole("status")).toContainText("in dark mode");
  await expect(page.getByRole("heading", { name: "Jade tokens" })).toBeVisible();
});

test("the Button guide includes the working example and basic JSX", async ({ page }) => {
  await page.goto("/iframe.html?viewMode=docs&externalAudit=1&id=components-actions-button--docs");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.locator(".guide-preview output")).toHaveText("Changes saved.");
  await expect(page.getByRole("tabpanel")).toContainText("<Button>Save changes</Button>");
  await page.getByRole("tab", { name: "Interactive example" }).click();
  await expect(page.getByRole("tabpanel")).toContainText("Changes saved.");
  // The tab has the code of the preview, so a third listing would only confuse.
  await expect(page.getByText(/source$/)).toHaveCount(0);
});

test("a component page is one main landmark and says where its code and parts belong", async ({ page }) => {
  const open = (id: string) => page.goto(`/iframe.html?viewMode=docs&externalAudit=1&id=components-inputs-${id}--docs`);
  await open("select");
  const main = page.getByRole("main");
  await expect(main).toHaveCount(1);
  await expect(main.getByRole("heading", { level: 1 })).toHaveText("Select");
  await main.getByText("Playground source").click();
  await expect(main.locator("details.example")).toContainText("export function Example");
  await open("checkbox");
  const part = page.locator(".guide-parts > details").filter({ hasText: "Checkbox.Card" });
  await part.locator("summary").first().click();
  await expect(part.locator("p").first()).toHaveText(
    "Use Checkbox.Card on its own and put Checkbox.Indicator inside it. The whole card is the checkbox.",
  );
});

test("a component page says when to choose another one and only explains state it has", async ({ page }) => {
  const open = async (id: string) => {
    await page.goto(`/iframe.html?viewMode=docs&externalAudit=1&id=components-${id}--docs`);
    await expect(page.getByRole("heading", { level: 2, name: "API reference" })).toBeVisible();
  };
  const others = page.getByRole("list", { name: "Use something else when" }).getByRole("link");
  await open("feedback-alert");
  await expect(others).toHaveText(["Callout", "StatusIndicator", "NotificationQueue"]);
  await expect(others.first()).toHaveAttribute("href", /callout--docs/);
  // A component that the list names is not repeated below.
  await expect(page.getByRole("link", { name: "Callout", exact: true })).toHaveCount(1);
  await expect(page.locator(".guide-pair")).toContainText(/^Do.*Avoid/);
  await open("actions-buttongroup");
  await expect(others).toContainText(["SegmentedControl", "Group"]);
  await open("inputs-segmentedcontrol");
  await expect(others).toContainText(["ButtonGroup", "Tabs"]);
  // What only concerns the example sits beside it.
  await open("inputs-asyncchoice");
  await expect(page.locator(".guide-demo")).toContainText("Search for North Jetty to see a failed request.");
  await expect(page.locator(".aq-guide > p").first()).toContainText("defaultChoices");
  // The name of a prop looks the same there as in the guidance.
  await open("typography-and-reading-readingprogress");
  const name = page.locator(".guide-demo > p > code");
  await expect(name).toHaveText("value");
  await expect(name).toHaveCSS("unicode-bidi", "isolate");
  await expect(name).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  const state = page.getByText(/to let the component manage its state/);
  for (const id of ["layout-stack", "layout-divider"]) {
    await open(id);
    await expect(state, id).toHaveCount(0);
  }
  for (const [id, own, value, change] of [
    ["navigation-tabs", "defaultValue", "value", "onChange"],
    ["inputs-textinput", "defaultValue", "value", "onChange"],
    ["inputs-checkbox", "defaultChecked", "checked", "onChange"],
    ["motion-disclosure", "defaultExpanded", "expanded", "onExpandedChange"],
  ] as const) {
    await open(id);
    await expect(state).toContainText(
      `Pass ${own} to let the component manage its state, or ${value} with ${change} to manage it yourself.`,
    );
  }
});

test("the links of an example keep their own look on the page of its component", async ({ page }) => {
  for (const id of ["forms-errorsummary", "navigation-tableofcontents"]) {
    const looks = async () => {
      const links = page.locator("#storybook-root, .guide-preview").getByRole("link");
      await expect(links.first()).toBeVisible();
      return links.evaluateAll((all) =>
        all.map((link) => [getComputedStyle(link).color, getComputedStyle(link).fontWeight]),
      );
    };
    await story(page, `components-${id}--playground`);
    const own = await looks();
    await page.goto(`/iframe.html?viewMode=docs&externalAudit=1&id=components-${id}--docs`);
    await expect.poll(looks, id).toEqual(own);
  }
});

test("the choosing patterns start with a table of components", async ({ page }) => {
  for (const [id, rows] of [
    ["choices", ["Select", "SegmentedControl", "RadioGroup", "AsyncChoice", "Checkbox", "Switch"]],
    ["feedback", ["Alert", "NotificationQueue", "StatusIndicator", "Badge", "Callout"]],
    ["overlays", ["Modal", "Drawer", "Menu", "Popover", "HoverCard", "Tooltip"]],
  ] as const) {
    await story(page, "patterns--" + id);
    const table = page.getByRole("table");
    for (const name of rows) await expect(table.getByRole("link", { name, exact: true })).toBeVisible();
    const [first, demo] = await Promise.all([table.boundingBox(), page.locator(".plate").boundingBox()]);
    expect(first!.y + first!.height).toBeLessThan(demo!.y);
  }
});

test("a row of actions ends with the primary one", async ({ page }) => {
  for (const [id, view, action, opener] of [
    ["components-layout-group--docs", "docs", "Publish"],
    ["components-actions-button--docs", "docs", "Save changes"],
    ["start-here--getting-started", "story", "Create collection"],
    ["patterns--fields", "story", "Save reading"],
    ["patterns--actions", "story", "Add to survey"],
    ["patterns--utilities", "story", "Copy search"],
    ["examples--review-queue", "story", "Approve", "Review Wintering birds"],
    ["patterns--overlays", "story", "Review import"],
    ["components-feedback-notificationqueue--docs", "docs", "Save note"],
    ["components-feedback-notificationqueue--floating", "story", "Save", "Edit station"],
  ] as const) {
    await page.goto(`/iframe.html?viewMode=${view}&externalAudit=1&id=${id}`);
    if (opener) await page.getByRole("button", { name: opener }).click();
    const primary = page.getByRole("button", { name: action, exact: true }).first();
    await expect.soft(primary, id).toContainClass("aq-primary");
    const row = primary.locator("..").getByRole("button");
    expect.soft(await row.count(), id).toBeGreaterThan(1);
    await expect.soft(row.last(), id).toHaveAccessibleName(action);
  }
});

test("only components open with the panel for controls", async ({ page }) => {
  const controls = page.getByRole("tab", { name: /Controls/ });
  const frame = page.frameLocator("#storybook-preview-iframe");
  for (const [id, title] of [
    ["patterns--choices", "Choosing an input"],
    ["workflows-field-inbox--overview", "Field inbox"],
  ] as const) {
    await page.goto("/?path=/story/" + id);
    await expect(frame.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expect.soft(controls, id).toHaveCount(0);
  }
  await page.goto("/?path=/story/components-actions-button--playground");
  await expect(controls).toBeVisible();
});

// Keep each batch short on WebKit. Discover all guides from the index, including new ones.
const batches = 3;
for (const group of ["start-here", "foundations", "patterns"]) {
  for (let batch = 0; batch < batches; batch++) {
    test(`a guide in ${group} has the title that its link promises (batch ${batch + 1})`, async ({ page }) => {
      const { entries } = (await (await page.request.get("/index.json")).json()) as {
        entries: Record<string, { id: string; name: string }>;
      };
      const guides = Object.values(entries).filter(({ id }) => id.startsWith(`${group}--`));
      expect(guides.length).toBeGreaterThanOrEqual(4);
      const pages = guides
        .filter(({ id }) => id !== "start-here--introduction")
        .toSorted((a, b) => a.id.localeCompare(b.id))
        .filter((_, index) => index % batches === batch);
      for (const { id, name } of pages) {
        await story(page, id);
        await expect.soft(page.getByRole("heading", { level: 1 }), id).toHaveText(name);
      }
    });
  }
}

test("an example stands clear of the prose before it", async ({ page }) => {
  await story(page, "start-here--getting-started");
  const gap = await page.locator(".aq-prose + .plate").evaluate((plate) => {
    return plate.getBoundingClientRect().top - plate.previousElementSibling!.getBoundingClientRect().bottom;
  });
  expect(gap).toBeGreaterThanOrEqual(24);
});

test("the skip link moves past the stations to the readings", async ({ page, browserName }) => {
  await story(page, "patterns--reading");
  // Safari leaves links out of the Tab order unless Option is held.
  await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
  const skip = page.getByRole("link", { name: "Skip to readings" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Morning readings" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("region", { name: "Morning readings" })).toBeFocused();
  await page.getByText("View source").click();
  await expect(page.locator(".example pre").last()).toContainText("Skip to readings");
});

test("a full-page shell fills a wide canvas", async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await story(page, "components-layout-appshell--full-page");
  expect((await page.locator(".aq-shell").boundingBox())!.width).toBe(1600);
});

test("the Color page follows the toolbar until a palette is picked", async ({ page }) => {
  await page.goto("/?path=/story/foundations--color&globals=accent:rose;appearance:dark");
  const frame = page.frameLocator("#storybook-preview-iframe");
  await expect(frame.getByRole("heading", { name: "Rose tokens" })).toBeVisible();
  await expect(frame.getByRole("radio", { name: "Dark" })).toBeChecked();
  await page.getByRole("button", { name: /rose/i }).click();
  await page.getByText("jade", { exact: true }).last().click();
  await expect(frame.getByRole("heading", { name: "Jade tokens" })).toBeVisible();
  await expect(frame.getByRole("radio", { name: "Dark" })).toBeChecked();
  await frame.getByRole("button", { name: /^plum$/i }).click();
  await expect(frame.getByRole("heading", { name: "Plum tokens" })).toBeVisible();
  await page.getByRole("button", { name: /jade/i }).click();
  await page.getByText("clay", { exact: true }).last().click();
  await expect(frame.getByRole("heading", { name: "Clay tokens" })).toBeVisible();
});

test("every color role is shown with its partner in both schemes", async ({ page }) => {
  await story(page, "foundations--color");
  await page.setViewportSize({ width: 320, height: 740 });
  const { semanticColors, contrast } = await import("../../packages/tokens/dist/index.js");
  const roles = page.locator(".role-list > li");
  await expect(roles).toHaveCount(Object.keys(semanticColors("aqua", "light")).length);
  // The purpose has the row to itself on a narrow screen.
  expect((await roles.first().locator("> div").first().boundingBox())!.width).toBeGreaterThan(200);
  const fill = roles.filter({ has: page.getByText("--aq-accent-fill", { exact: true }) }).filter({
    hasText: "--aq-on-accent",
  });
  for (const [scheme, name] of [
    ["light", "Light"],
    ["dark", "Dark"],
  ] as const) {
    const colors = semanticColors("aqua", scheme);
    const sample = fill.first().locator(".role-sample").filter({ hasText: name });
    await expect(sample).toContainText(contrast(colors["accent-fill"], colors["on-accent"]).toFixed(2));
  }
});

test("the Tokens page lists, filters and copies every variable", async ({ page, context, browserName }) => {
  await story(page, "foundations--tokens");
  const css = await readFile("packages/tokens/dist/styles.css", "utf8");
  const declared = new Set([...css.matchAll(/(--aq-[\w-]+):/g)].map(([, name]) => name));
  const listed = await page.locator("tbody code").evaluateAll((codes) => codes.map((code) => code.textContent));
  expect(listed.filter((name) => name.startsWith("--aq-")).toSorted()).toEqual([...declared].toSorted());
  await page.setViewportSize({ width: 320, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  const filter = page.getByRole("searchbox", { name: "Filter tokens" });
  await filter.fill("headed sections");
  await expect(page.getByRole("status")).toHaveText("2 tokens");
  await expect(page.getByRole("row", { name: /--aq-space-lg/ })).toContainText('gap="lg"');
  if (browserName !== "chromium") return;
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const copy = page.getByRole("button", { name: "Copy --aq-space-lg" });
  await copy.press("Enter");
  await expect(page.getByRole("button", { name: "Copied --aq-space-lg" })).toBeFocused();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("var(--aq-space-lg)");
});

test("samples name their variable and the station ID keeps the identifier face", async ({ page }) => {
  await story(page, "foundations--geometry");
  for (const name of ["--aq-space-md", "--aq-radius-md", "--aq-control-md"])
    await expect.soft(page.getByText(name, { exact: false }).first(), name).toBeVisible();
  await story(page, "foundations--typography");
  for (const name of ["--aq-h1-size", "--aq-type-sm", "--aq-leading-body", "--aq-reading-leading"])
    await expect.soft(page.getByText(name, { exact: true }), name).toBeVisible();
  await story(page, "patterns--actions");
  // The source below the example shows the same ID.
  await expect(page.locator("bdi").getByText("NW-034", { exact: true })).toHaveCSS("font-family", /Mono/);
});

test.describe("motion samples", () => {
  const samples = (page: Page) =>
    page.locator(".motion-track > span").evaluateAll((marks) => marks.map((mark) => mark.getBoundingClientRect().left));

  test("replay each duration", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await story(page, "foundations--motion");
    const { durations } = await import("../../packages/tokens/dist/index.js");
    const marks = page.locator(".motion-track > span");
    await expect(marks).toHaveCount(Object.keys(durations).length);
    const times = await marks.evaluateAll((all) => all.map((mark) => getComputedStyle(mark).transitionDuration));
    expect(times).toEqual(Object.values(durations).map((time) => time / 1000 + "s"));
    await page.evaluate(() => {
      document.addEventListener("transitionrun", ({ target }) => {
        if ((target as Element).matches(".motion-track > span")) document.body.dataset.ran = "true";
      });
    });
    const before = await samples(page);
    await page.getByRole("button", { name: "Replay" }).click();
    await expect(page.locator("body")).toHaveAttribute("data-ran", "true");
    await expect.poll(async () => (await samples(page))[2]!).toBeGreaterThan(before[2]! + 100);
    await page.getByRole("switch", { name: "Preview reduced motion" }).press("Space");
    await expect(marks.first()).toHaveCSS("transition-duration", "0s");
    await expect(page.getByRole("img", { name: /slowing/ })).toBeVisible();
    await expect(page.getByText("--aq-motion-ease", { exact: true })).toBeVisible();
  });

  test("arrive without moving when the system reduces motion", async ({ page }) => {
    await story(page, "foundations--motion");
    await expect(page.getByRole("switch", { name: "Preview reduced motion" })).toBeChecked();
    await expect(page.locator(".motion-track > span").first()).toHaveCSS("transition-duration", "0s");
    const before = await samples(page);
    await page.getByRole("button", { name: "Replay" }).click();
    const after = await samples(page);
    expect(after[0]! - before[0]!).toBeGreaterThan(100);
  });

  test("tiles that do nothing stay in place under the pointer", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await story(page, "foundations--geometry");
    const tile = page.locator(".elevation .scale-tile").first();
    await tile.hover();
    await expect(tile).toHaveCSS("transform", "none");
    await expect(tile).toHaveCSS("transition-duration", "0s");
  });
});
