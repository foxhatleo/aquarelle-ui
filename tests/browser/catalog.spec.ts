import { test, expect, type Page } from "@playwright/test";

import { accents, contrast, semanticColors } from "../../packages/tokens/dist/index.js";

const hex = (rgb: string) =>
  "#" + (rgb.match(/\d+/g) ?? []).map((channel) => Number(channel).toString(16).padStart(2, "0")).join("");
const preview = (page: Page) => page.frameLocator("#storybook-preview-iframe");

test("the sidebar lists Docs first and Playground logs and resets an edited button", async ({ page }) => {
  await page.goto("/?path=/story/start-here--introduction");
  const frame = preview(page);
  await expect(frame.getByText("Get started")).toBeVisible();
  await page.getByText("Actions", { exact: true }).first().click();
  await page.getByText("Button", { exact: true }).first().click();
  const docs = page.getByText("Docs", { exact: true }).first();
  await expect(docs).toBeVisible();
  expect(
    await docs.evaluate((el) =>
      Boolean(
        el.compareDocumentPosition(
          [...document.querySelectorAll("span")].find((i) => i.textContent === "Playground")!,
        ) & Node.DOCUMENT_POSITION_FOLLOWING,
      ),
    ),
  ).toBe(true);
  await docs.click();
  await expect(frame.getByRole("heading", { level: 1, name: "Button" })).toBeVisible();
  await frame.getByRole("searchbox", { name: "Filter Button props" }).fill("onClick");
  await expect(frame.getByRole("rowheader", { name: "onClick", exact: true })).toBeVisible();
  await frame.getByRole("link", { name: "Open Playground" }).click();
  const controls = page.getByRole("tab", { name: /Controls/ });
  await controls.click();
  const label = page.locator("#control-children");
  await label.fill("Apply changes");
  await frame.getByRole("button", { name: "Apply changes" }).click();
  await page.getByRole("tab", { name: /Actions/ }).click();
  await expect(page.getByText("onClick:", { exact: false }).first()).toBeVisible();
  await controls.click();
  await page.getByRole("button", { name: "Reset controls" }).click();
  await expect(frame.getByRole("button", { name: "Save changes" })).toBeVisible();
});
test("the sidebar orders components by task and leaves out parts and replays", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "The sidebar does not depend on the engine.");
  // The address of a part still opens it, with controls that work.
  await page.goto("/?path=/story/components-overlays-menu--menu-label");
  const frame = preview(page);
  await page.locator("#control-children").fill("Survey");
  await frame.getByRole("button", { name: "More actions" }).click();
  await expect(frame.getByText("Survey", { exact: true })).toBeVisible();
  const items = page.locator(".sidebar-item");
  await page.goto("/?path=/story/components-overlays-menu--playground");
  await expect(items.filter({ hasText: /^Playground$/ })).toBeVisible();
  const names = (await items.allInnerTexts()).map((name) => name.trim());
  expect(names).toEqual(expect.arrayContaining(["Docs", "Playground", "Danger", "Folders"]));
  for (const hidden of ["Interaction", "Activate", "MenuDivider", "Menu.Search"]) expect(names).not.toContain(hidden);
  expect(names.filter((name) => ["Actions", "Inputs", "Layout", "Accessibility"].includes(name))).toEqual([
    "Actions",
    "Inputs",
    "Layout",
    "Accessibility",
  ]);
  await items.filter({ hasText: /^Actions$/ }).click();
  await expect(items.filter({ hasText: /^(ActionIcon|Button)/ })).toHaveText([
    "ActionIcon",
    "ActionIconGroup",
    "Button",
    "ButtonGroup",
  ]);
  // Docs name the states that a reader can open, and list the parts below.
  await page.goto("/iframe.html?viewMode=docs&externalAudit=1&id=components-overlays-menu--docs");
  const links = page.locator(".guide-demo .guide-links").getByRole("link");
  await expect(links.first()).toHaveText("Open Playground");
  await expect(links.filter({ hasText: /Interaction|Activate|Divider/ })).toHaveCount(0);
  await expect(page.locator(".guide-parts summary").filter({ hasText: "MenuDivider" })).toBeVisible();
});
test("appearance and accent follow system changes across Docs, the manager and Playground", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/?path=/docs/components-actions-button--docs&globals=appearance:system;accent:plum");
  const frame = preview(page);
  const html = frame.locator("html");
  const logo = page.getByAltText("Aquarelle");
  await expect(frame.locator(".aq-guide h1")).toBeVisible();
  await expect(html).toHaveAttribute("data-mantine-color-scheme", "light");
  const light = await logo.getAttribute("src");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(html).toHaveAttribute("data-mantine-color-scheme", "dark");
  await expect(logo).not.toHaveAttribute("src", light!);
  const dark = await logo.getAttribute("src");
  const accent = () => html.evaluate((e) => getComputedStyle(e).getPropertyValue("--aq-accent"));
  const plum = await accent();
  await page.getByRole("button", { name: /plum/i }).click();
  await page.getByText("jade", { exact: true }).last().click();
  await expect.poll(accent).not.toEqual(plum);
  await expect(logo).not.toHaveAttribute("src", dark!);
  const jade = await accent();
  await frame.getByRole("link", { name: "Open Playground" }).click();
  await expect(frame.getByRole("button", { name: "Save changes" })).toBeVisible();
  await expect(html).toHaveAttribute("data-mantine-color-scheme", "dark");
  await expect.poll(accent).toEqual(jade);
  await expect(page.getByText("Quick Start", { exact: true })).toHaveCount(0);
});

for (const [slug, control, original, changed, trigger] of [
  ["layout-box", "children", "Low tide at North Jetty", "Low tide observation", ""],
  ["inputs-fileinput", "label", "Field notes", "Attach a survey", ""],
  ["navigation-tabs", "defaultValue", "notes", "media", ""],
  ["feedback-confirmdialog", "title", "Delete observation?", "Remove record?", "Delete observation"],
  ["data-display-datatable", "caption", "Channel survey", "Harbor survey", ""],
] as const) {
  test(slug + " accepts and resets Controls from Docs", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "Representative manager coverage on the other engines uses Button.");
    await page.goto("/?path=/docs/components-" + slug + "--docs");
    const frame = preview(page);
    await frame.getByRole("link", { name: "Open Playground" }).click();
    await page.getByRole("tab", { name: /Controls/ }).click();
    const editor = page.locator("#control-" + control);
    await editor.fill(changed);
    if (trigger) await frame.getByRole("button", { name: trigger }).click();
    if (control === "defaultValue") {
      await expect(frame.getByRole("tab", { name: "Photos" })).toHaveAttribute("aria-selected", "true");
    } else await expect(frame.getByText(changed, { exact: true }).first()).toBeVisible();
    if (trigger) await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Reset controls" }).click();
    await expect(editor).toHaveValue(original);
    if (control === "defaultValue")
      await expect(frame.getByRole("tab", { name: "Notes" })).toHaveAttribute("aria-selected", "true");
  });
}
// Reset before the preview has acknowledged the edit. Waiting for the URL
// or opening the menu first would cover only the settled case below.
test("immediate reset restores both the Menu position control and the open menu", async ({ page }) => {
  await page.goto("/?path=/story/components-overlays-menu--playground");
  const frame = preview(page);
  const trigger = frame.getByRole("button", { name: "More actions" });
  await expect(trigger).toBeVisible();
  await page.getByRole("tab", { name: /Controls/ }).click();
  const position = page.locator("#control-position");
  const reset = page.getByRole("button", { name: "Reset controls" });
  // The example leaves the position to the theme, so its control starts without a choice.
  const unset = "Choose option...";
  await expect(position).toHaveValue(unset);
  for (const label of ["bottom-end", "bottom"]) {
    await position.selectOption({ label });
    await reset.click();
    await expect(position).toHaveValue(unset);
    await trigger.press("Enter");
    await expect(frame.getByRole("menu")).toHaveAttribute("data-position", "bottom-start");
    await expect(frame.getByRole("menuitem", { name: "Edit notes" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
    await expect(page).not.toHaveURL(/position:/);
  }
});

test("immediate reset reconciles overlapping edits to separate Button controls", async ({ page }) => {
  await page.goto("/?path=/story/components-actions-button--playground");
  const button = preview(page).getByRole("button", { name: "Save changes" });
  await expect(button).toBeVisible();
  await page.getByRole("tab", { name: /Controls/ }).click();
  const size = page.locator("#control-size");
  const variant = page.locator("#control-variant");
  await expect(size).toHaveValue("md");
  await expect(variant).toHaveValue("filled");
  await size.selectOption({ label: "lg" });
  await variant.selectOption({ label: "outline" });
  await page.getByRole("button", { name: "Reset controls" }).click();
  await expect(size).toHaveValue("md");
  await expect(variant).toHaveValue("filled");
  await expect(button).toHaveAttribute("data-size", "md");
  await expect(button).toHaveAttribute("data-variant", "filled");
  await expect(page).not.toHaveURL(/(?:size|variant):/);
});

test("Menu position changes and the keyboard interaction can replay", async ({ page, browserName }) => {
  test.skip(
    browserName !== "chromium",
    "The catalog does not depend on the engine. gallery.spec.ts returns the focus of a menu in every engine.",
  );
  await page.goto("/?path=/docs/components-overlays-menu--docs");
  const frame = preview(page);
  await frame.getByRole("link", { name: "Open Playground" }).click();
  await page.getByRole("tab", { name: /Controls/ }).click();
  const position = page.locator("#control-position");
  await position.selectOption({ label: "right-start" });
  await expect(page).toHaveURL(/position:right-start/);
  await page.reload();
  await expect(position).toHaveValue("right-start");
  const trigger = frame.getByRole("button", { name: "More actions" });
  await trigger.click();
  await expect(frame.getByRole("menuitem", { name: "Edit notes" })).toBeVisible();
  await expect(frame.getByRole("menu")).toHaveAttribute("data-position", "right-start");
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(frame.getByRole("menu")).toBeHidden();
  await page.getByRole("button", { name: "Reset controls" }).click();
  await expect(position.locator("option:checked")).toHaveText("Choose option...");
  // The sidebar leaves this replay out. Its address still opens it.
  await page.goto("/?path=/story/components-overlays-menu--interaction");
  // Clicking the manager tab during playback can steal focus from the menu trigger before Enter.
  await expect(frame.locator("#storybook-root")).toHaveAttribute(
    "data-completed",
    "components-overlays-menu--interaction",
  );
  await page.getByRole("tab", { name: /Interactions/ }).click();
  await expect(page.getByRole("tab", { name: /Interactions/ })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByText("toHaveFocus", { exact: false }).last()).toBeVisible();
});

test("controlled sort and selection survive a change of appearance", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "The three browser projects also exercise table behavior in the workflow.");
  await page.goto("/?path=/story/components-data-display-datatable--playground");
  const frame = preview(page);
  const depth = frame.getByRole("button", { name: "Depth" });
  await depth.focus();
  await page.keyboard.press("Enter");
  const header = frame.getByRole("columnheader", { name: "Depth" });
  await expect(header).toHaveAttribute("aria-sort", "ascending");
  const east = frame.getByRole("checkbox", { name: "Select East Pier" });
  await east.click();
  await expect(east).toBeChecked();
  await expect(page).toHaveURL(/selection/);
  await page.getByText("light", { exact: true }).first().click();
  await page.getByText("dark", { exact: true }).last().click();
  await expect(frame.locator("html")).toHaveAttribute("data-mantine-color-scheme", "dark");
  await expect(east).toBeChecked();
  await expect(header).toHaveAttribute("aria-sort", "ascending");
  await page.getByRole("tab", { name: /Controls/ }).click();
  await page.getByRole("button", { name: "Reset controls" }).click();
  await expect(east).not.toBeChecked();
  await expect(header).not.toHaveAttribute("aria-sort", "ascending");
});

test("Controls list what a component is for and what a named state sets", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "The list of controls does not depend on the engine.");
  const controls = page.getByRole("tab", { name: /Controls/ });
  const row = (name: string) => page.getByRole("row").filter({ has: page.getByText(name, { exact: true }) });
  for (const [slug, names] of [
    ["inputs-checkbox", ["checked", "disabled"]],
    ["inputs-textinput", ["value", "readOnly"]],
  ] as const) {
    await page.goto("/?path=/story/components-" + slug + "--playground");
    await controls.click();
    for (const name of names) await expect(row(name).getByRole("button", { name: /^Set / })).toBeVisible();
    await expect(row("unselectable")).toHaveCount(0);
  }
  // A named state adds what it sets.
  await expect(row("classNames")).toHaveCount(0);
  await page.goto("/?path=/story/components-inputs-textinput--invalid");
  await expect(row("classNames")).toHaveCount(1);
});

test("Controls offer an icon on each side of a button", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "The list of controls does not depend on the engine.");
  await page.goto("/?path=/story/components-actions-button--playground");
  await page.getByRole("tab", { name: /Controls/ }).click();
  const button = preview(page).getByRole("button");
  for (const [side, icon] of [
    ["left", "Plus"],
    ["right", "Arrow"],
  ] as const) {
    await page.locator(`#control-${side}Section`).selectOption({ label: icon });
    await expect(button.locator(`[data-position=${side}] svg`)).toBeVisible();
  }
  // Storybook would put the props of every part in the story file, such as Button.Group, before those of the example.
  const names = page.locator("#storybook-panel-root tbody td:first-child > span:first-child");
  expect((await names.allTextContents()).slice(0, 3)).toEqual(["children", "variant", "size"]);
});

test("Reset brings back an example that a value broke", async ({ page }) => {
  await page.goto("/?path=/story/components-actions-button--playground");
  const frame = preview(page);
  const button = frame.getByRole("button", { name: "Save changes" });
  await expect(button).toBeVisible();
  await page.getByRole("tab", { name: /Controls/ }).click();
  // No control offers this value. Mantine calls it as a function.
  await frame.locator("html").evaluate(() => {
    const { __STORYBOOK_ADDONS_CHANNEL__: channel } = window as unknown as {
      __STORYBOOK_ADDONS_CHANNEL__: { emit: (event: string, change: object) => void };
    };
    channel.emit("updateStoryArgs", { storyId: "components-actions-button--playground", updatedArgs: { vars: {} } });
  });
  await expect(frame.locator("#error-message")).toBeVisible();
  await page.getByRole("button", { name: "Reset controls" }).click();
  await expect(frame.locator("#error-message")).toBeHidden();
  await expect(button).toBeVisible();
  // The example works as before, and a later edit keeps its state.
  await page.locator("#control-size").selectOption({ label: "lg" });
  await expect(button).toHaveAttribute("data-size", "lg");
});

test("switching the Button host scopes link attributes and preserves content", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "One engine checks host-specific control visibility.");
  await page.goto("/?path=/story/components-actions-button--playground");
  const frame = preview(page);
  await page.getByRole("tab", { name: /Controls/ }).click();
  const host = page.locator("#control-component");
  await host.selectOption({ label: "a" });
  const href = page.getByRole("row").filter({ has: page.getByText("href", { exact: true }) });
  await href.getByRole("button", { name: "Set string" }).click();
  await page.locator("#control-href").fill("#sample");
  await expect(frame.getByRole("link", { name: "Save changes" })).toHaveAttribute("href", "#sample");
  await host.selectOption({ label: "button" });
  await expect(href).toHaveCount(0);
  const button = frame.getByRole("button", { name: "Save changes" });
  await expect(button).toBeVisible();
  expect(await button.getAttribute("href")).toBeNull();
});

test("the current sidebar row stays readable in dark for every accent", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "The colors do not depend on the engine, and this loads the manager often.");
  const row = page.locator('.sidebar-item[data-selected="true"]');
  for (const accent of accents) {
    await page.goto(`/?path=/docs/components-actions-button--docs&globals=appearance:dark;accent:${accent}`);
    // The manager starts in light and applies the accent together with its logo.
    const mark = encodeURIComponent(semanticColors(accent, "dark").accent);
    await expect(page.getByAltText("Aquarelle")).toHaveAttribute("src", new RegExp(mark));
    const [text, fill] = await row.evaluate((element) => [
      getComputedStyle(element).color,
      getComputedStyle(element, "::before").backgroundColor,
    ]);
    expect.soft(contrast(hex(text!), hex(fill!)), accent).toBeGreaterThanOrEqual(4.5);
  }
});

test("dialogs and pagination take the names of their controls from the provider", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "The names do not depend on the engine.");
  const open = (id: string, view = "story") =>
    page.goto(
      `/iframe.html?viewMode=${view}&externalAudit=1&id=components-${id}--${view === "docs" ? view : "playground"}`,
    );
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await open("navigation-pagination");
  await expect(button("Previous page")).toBeVisible();
  await expect(button("Next page")).toBeVisible();
  for (const [id, trigger] of [
    ["overlays-modal", "Review import"],
    ["overlays-drawer", "Show filters"],
  ] as const) {
    await open(id);
    await button(trigger).click();
    await expect(page.getByRole("dialog").getByRole("button", { name: "Close", exact: true })).toBeVisible();
  }
  // Copied code with its own names would leave a translated app in English.
  for (const id of ["navigation-pagination", "overlays-modal", "overlays-drawer"]) {
    await open(id, "docs");
    const source = page.locator(".aq-guide > .example");
    await source.getByText("Playground source").click();
    await expect(source).toContainText("export function Example");
    await expect(source).not.toContainText(/closeButtonProps|getControlProps/);
  }
});

test("the API reference opens with the props that people use", async ({ page }) => {
  const reference = async (id: string) => {
    await page.goto("/iframe.html?viewMode=docs&externalAudit=1&id=components-" + id + "--docs");
    await expect(page.getByRole("table", { name: "Props" }).first()).toBeVisible();
    // Only an open group has rows.
    return page.locator(".aq-guide > .reference").getByRole("rowheader").locator("code").allTextContents();
  };
  const button = await reference("actions-button");
  expect(button.slice(0, 3)).toEqual(["children", "variant", "size"]);
  expect(button).not.toContain("defaultChecked");
  await expect(page.getByText("Also accepts style props and native attributes.")).toBeVisible();
  expect((await reference("inputs-select")).slice(0, 5)).toContain("data");
  expect(await reference("data-display-datatable")).toContain("pageSize");
  expect(await reference("layout-splitview")).toContain("defaultSize");
  // React declares these for the input element, and Mantine leaves them out of its own comments.
  expect(await reference("inputs-checkbox")).toEqual(expect.arrayContaining(["checked", "disabled"]));
  const field = await reference("inputs-textinput");
  expect(field).toEqual(expect.arrayContaining(["value", "readOnly"]));
  expect(field).not.toContain("checked");
});

test("the API reference shows the defaults that Aquarelle changes", async ({ page }) => {
  const defaults = async (id: string, name: string, prop: string) => {
    await page.goto("/iframe.html?viewMode=docs&externalAudit=1&id=components-" + id + "--docs");
    await page.getByRole("searchbox", { name: `Filter ${name} props` }).fill(prop);
    return page.getByRole("row").filter({ has: page.getByRole("rowheader", { name: prop, exact: true }) });
  };
  const toggle = await defaults("inputs-passwordinput", "PasswordInput", "visibilityToggleFocusable");
  await expect(toggle).toContainText("Aquarelle default true");
  const size = await defaults("inputs-checkbox", "Checkbox", "size");
  await expect(size).toContainText("Aquarelle default 'sm'");
  // The theme sets the color of the stars and the time of a dialog, but an application cannot.
  await expect(await defaults("inputs-rating", "Rating", "color")).toHaveCount(0);
  await expect(await defaults("overlays-modal", "Modal", "transitionProps")).toHaveCount(0);
  const events = await defaults("overlays-tooltip", "Tooltip", "events");
  await expect(events).toContainText("Aquarelle default { hover: true, focus: true, touch: false }");
  // Mantine and Aquarelle agree here, so the reader sees an ordinary default.
  const label = await defaults("inputs-checkbox", "Checkbox", "labelPosition");
  await expect(label).toContainText("Default 'right'");
  await expect(label).not.toContainText("Aquarelle");
  // React's types allow content in an input element, which then throws.
  await expect(await defaults("inputs-input", "Input", "children")).toHaveCount(0);
  await expect(page.getByText("No matching props.")).toBeVisible();
});

test("the API reference lists accepted values and defines the types it names", async ({ page }) => {
  const open = async (id: string, globals = "") => {
    await page.goto("/iframe.html?viewMode=docs&externalAudit=1&id=components-" + id + "--docs&globals=" + globals);
    await expect(page.getByRole("table", { name: "Props" }).first()).toBeVisible();
  };
  const row = (name: string) =>
    page.getByRole("row").filter({ has: page.getByRole("rowheader", { name, exact: true }) });
  await open("actions-button");
  const values = row("variant").first().locator(".values");
  await expect(values.first().locator("code")).toHaveText(["filled", "default", "light", "outline", "subtle"]);
  await expect(values.last()).toHaveText("Inherited from Mantine transparentwhite");
  await expect(row("size").first().locator(".values code").first()).toHaveText("xs");
  await expect(row("color").first()).toContainText('"danger" | "info" | "neutral" | "success" | "warning"');
  for (const name of ["radius", "gradient", "autoContrast", "styles", "bg"]) await expect(row(name)).toHaveCount(0);
  await expect(page.locator(".guide-strip").first().getByRole("button")).toHaveCount(5);

  await open("conversation-composer");
  await expect(row("status Required").locator(".values")).toContainText("streaming");

  const columns = row("columns Required");
  const type = columns.getByRole("link", { name: "Column" });
  for (const appearance of ["light", "dark"] as const) {
    await open("data-display-datatable", `appearance:${appearance};accent:rose`);
    const color = async () => hex(await type.evaluate((element) => getComputedStyle(element).color));
    await expect.poll(color, appearance).toBe(semanticColors("rose", appearance).accent);
  }
  await expect(columns).toContainText("readonly Column<Row>[]");
  await type.press("Enter");
  const members = page.getByRole("table", { name: "Column", exact: true });
  await expect(members).toBeInViewport();
  await expect(members.getByRole("rowheader")).toContainText(["id", "label", "value", "render"]);
  await expect(members.getByRole("rowheader", { name: "sortable", exact: true })).toBeVisible();
});

test("the API reference explains each shape of a message part", async ({ page }) => {
  await page.goto("/iframe.html?viewMode=docs&externalAudit=1&id=components-conversation-chatmessage--docs");
  await page.locator("#type-ChatPart > summary").click();
  const shapes = page.locator("#type-ChatPart table");
  await expect(shapes).toHaveCount(8);
  const waiting = page.getByRole("table", { name: "ChatPart, shape 7 of 8" });
  await expect(waiting.getByRole("row", { name: /^status Required/ })).toContainText("a question to the reader");
  await expect(waiting.getByRole("rowheader")).toContainText(["type", "id", "name", "status", "approvalId"]);
});

test("a change of one argument lets the component animate", async ({ page }) => {
  const id = "components-motion-reveal--playground";
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/iframe.html?viewMode=story&externalAudit=1&id=" + id + "&globals=appearance:light;accent:aqua");
  await expect(page.locator("#storybook-root")).toHaveAttribute("data-completed", id);
  const seen = await page.evaluate(async (storyId) => {
    const properties: string[] = [];
    document.addEventListener("transitionrun", (event) => properties.push(event.propertyName));
    const root = document.querySelector(".aq-reveal")!;
    const { __STORYBOOK_ADDONS_CHANNEL__: channel } = window as unknown as {
      __STORYBOOK_ADDONS_CHANNEL__: { emit: (event: string, change: object) => void };
    };
    channel.emit("updateStoryArgs", { storyId, updatedArgs: { visible: false } });
    const opacities = new Set<number>();
    const start = performance.now();
    while (performance.now() - start < 1000) {
      await new Promise(requestAnimationFrame);
      for (const element of [root, ...root.querySelectorAll("*")])
        opacities.add(Number(getComputedStyle(element).opacity));
    }
    return { properties, between: [...opacities].filter((value) => value > 0 && value < 1).length };
  }, id);
  expect(seen.properties).toContain("opacity");
  expect(seen.between).toBeGreaterThan(0);
});

test("a button shows and hides the panel of Reveal on its page and in Playground", async ({ page }) => {
  const id = "components-motion-reveal";
  await page.emulateMedia({ reducedMotion: "no-preference" });
  for (const view of ["docs", "story"] as const) {
    const name = view === "docs" ? "docs" : "playground";
    await page.goto(`/iframe.html?viewMode=${view}&externalAudit=1&id=${id}--${name}`);
    const toggle = page.getByRole("button", { name: "Station status" });
    await expect(toggle, name).toHaveAttribute("aria-expanded", "true");
    const panel = page.locator(".aq-reveal").first();
    // Listen before the press. On a busy machine it could otherwise come first.
    await panel.evaluate((element: HTMLElement) =>
      element.addEventListener("transitionrun", () => {
        element.dataset.faded = "true";
      }),
    );
    await toggle.press("Enter");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(panel).toHaveAttribute("inert", "");
    await expect(panel).toHaveAttribute("data-faded", "true");
    await toggle.press("Enter");
    await expect(panel).toBeVisible();
    await expect(panel).not.toHaveAttribute("inert");
    await expect(toggle).toBeFocused();
  }
  // Only the page has code to copy, which keeps the state itself.
  await page.goto(`/iframe.html?viewMode=docs&externalAudit=1&id=${id}--docs`);
  await page.getByRole("tab", { name: "Interactive example" }).click();
  await expect(page.getByRole("tabpanel")).toContainText("onClick={() => show(!visible)}");
});

test("a story opens in its appearance without fading into it", async ({ page }) => {
  const id = "patterns--actions";
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    const note = ({ target }: Event) => {
      const root = document.querySelector<HTMLElement>("#storybook-root");
      if (root?.contains(target as Node)) root.dataset.faded = "true";
    };
    document.addEventListener("transitionrun", note);
    // The story then presses a toggle by itself, which fades to its pressed fill on purpose.
    const pressed = () => {
      document.querySelector<HTMLElement>("#storybook-root")!.dataset.pressed = "true";
      document.removeEventListener("transitionrun", note);
    };
    document.addEventListener("pointerdown", pressed, { capture: true, once: true });
  });
  await page.goto("/iframe.html?viewMode=story&externalAudit=1&id=" + id + "&globals=appearance:dark;accent:aqua");
  const root = page.locator("#storybook-root");
  await expect(root).toHaveAttribute("data-completed", id);
  await expect(root).toHaveAttribute("data-pressed", "true");
  await expect(root).not.toHaveAttribute("data-faded");
});

test("the Code tab offers each component's own snippet and leaves named states alone", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "The snippets do not depend on the engine, and this loads the manager often.");
  test.slow();
  const code = page.getByRole("tab", { name: "Code", exact: true });
  for (const [slug, name, text] of [
    ["inputs-checkbox", "Checkbox", "Include the original photographs"],
    ["overlays-drawer", "Drawer", "Show filters"],
    ["overlays-menu", "Menu", "More actions"],
    ["inputs-select", "Select", "Starting point"],
    ["actions-button", "Button", "Save changes"],
  ] as const) {
    await page.goto("/?path=/story/components-" + slug + "--playground");
    await code.click();
    const panel = page.getByRole("tabpanel");
    await expect(panel).toContainText(
      new RegExp("import \\{[^}]*\\b" + name + '\\b[^}]*\\} from "@aquarelle-ui/react"'),
    );
    await expect(panel).toContainText("<" + name);
    // The code describes the example above it.
    await expect(preview(page).getByText(text, { exact: true })).toBeVisible();
    await expect(panel).toContainText(text);
    await expect(panel).not.toContainText(/story\(|Example/);
  }
  // Their canvas differs from the snippet, so copying it would give the wrong code.
  const controls = page.getByRole("tab", { name: /Controls/ });
  for (const id of ["actions-button--link", "data-display-datatable--external-result", "overlays-modal--modal-body"]) {
    await page.goto("/?path=/story/components-" + id);
    // Storybook remembers the Code tab and falls back to the first one here.
    await expect(controls).toHaveAttribute("aria-selected", "true");
    await expect(code).toHaveCount(0);
  }
});
