import { expect, test, type Locator, type Page } from "@playwright/test";

import { spacing } from "../../packages/tokens/dist/index.js";
import { story } from "./story.js";

// These run against the built stylesheets in the order an application loads them, in every engine.
const pixels = (step: keyof typeof spacing) => Number.parseFloat(spacing[step]) * 16 + "px";
const rect = async (item: Locator) => (await item.boundingBox())!;

/** The words that name a group, wherever they are. */
async function nameOf(group: Locator) {
  const id = await group.getAttribute("aria-labelledby");
  return id ? group.page().locator(`[id="${id}"]`) : group.locator("legend");
}

for (const [id, name, fields] of [
  ["inputs-asyncchoice", "Destination", ["Find a station"]],
  ["forms-formsection", "Station", ["Name"]],
] as const)
  for (const width of [1000, 320])
    test(`the name of ${id} sits above its fields at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await story(page, `components-${id}--playground`);
      const group = page.getByRole("group", { name, exact: true });
      const title = await rect(await nameOf(group));
      expect(title.height).toBeGreaterThan(0);
      let above = title;
      for (const label of fields) {
        const field = await rect(group.getByLabel(label, { exact: true }));
        const words = await rect(group.getByText(label, { exact: true }));
        expect(words.y).toBeGreaterThanOrEqual(title.y + title.height);
        expect(field.y).toBeGreaterThanOrEqual(words.y + words.height);
        // The next field is beside the last one or below it.
        if (above !== title) {
          const beside = field.x >= above.x + above.width || field.x + field.width <= above.x;
          expect(beside || field.y >= above.y + above.height).toBe(true);
        }
        above = field;
      }
    });

// Safari takes the Tab key to buttons only with Option, as in its default settings.
async function tabTo(page: Page, target: Locator, browserName: string) {
  const focused = () => target.evaluate((el) => el === document.activeElement);
  for (let i = 0; i < 8 && !(await focused()); i++)
    await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
  await expect(target).toBeFocused();
}
for (const id of [
  "textinput",
  "textarea",
  "numberinput",
  "passwordinput",
  "fileinput",
  "pininput",
  "select",
  "nativeselect",
  "multiselect",
  "tagsinput",
  "autocomplete",
  "colorinput",
  "datefield",
  "daterange",
  "asyncchoice",
])
  test(`the Tab key shows a ring on ${id}`, async ({ page, browserName }) => {
    await story(page, `components-inputs-${id}--playground`);
    const input = page
      .locator("#storybook-root .aq-input:is(input, textarea, select, button), #storybook-root .aq-input input")
      .first();
    await tabTo(page, input, browserName);
    const ring = await input.evaluate((el) => {
      const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(el.closest(".aq-input")!);
      return [outlineStyle, outlineWidth, outlineOffset];
    });
    expect(ring).toEqual(["solid", "2px", "2px"]);
  });

test("VisuallyHidden explains the label below the button without changing its name", async ({ page, browserName }) => {
  await story(page, "components-accessibility-visuallyhidden--playground");
  const button = page.getByRole("button", { name: "Add a record", exact: true });
  const hint = page.getByText(/screen reader to hear its hidden label/);
  await expect(hint).toBeVisible();
  await tabTo(page, button, browserName);
  const box = await rect(button);
  expect((await rect(hint)).y).toBeGreaterThan(box.y + box.height);
});

test("original components keep their spacing beside the Mantine styles", async ({ page }) => {
  for (const [id, selector, styles] of [
    [
      "data-display-datatable",
      ".aq-collection tbody td:last-child",
      { "padding-top": "sm", "padding-inline-end": "sm" },
    ],
    ["typography-and-reading-callout", ".aq-callout", { "padding-top": "sm", "padding-inline-start": "sm" }],
    ["forms-savebar", ".aq-save", { "padding-top": "md", "column-gap": "sm" }],
    ["layout-pageheader", ".aq-page-head", { "column-gap": "sm" }],
    ["conversation-chat", ".aq-chat", { "row-gap": "lg" }],
  ] as const) {
    await story(page, `components-${id}--playground`);
    for (const [property, step] of Object.entries(styles))
      await expect.soft(page.locator(selector).first(), id + " " + property).toHaveCSS(property, pixels(step));
  }
});
