import { expect, test } from "@playwright/test";

import { story } from "./story.js";

const guides = [
  "integration",
  "server-rendering",
  "customization",
  "accessibility",
  "design-principles",
  "typography",
  "state",
  "workflows",
  "conversation",
];

test("the guides of the repository are pages whose links lead somewhere", async ({ page }) => {
  const { entries } = (await (await page.request.get("/index.json")).json()) as { entries: Record<string, object> };
  await page.setViewportSize({ width: 320, height: 740 });
  for (const name of guides) {
    const id = "start-here--" + name;
    await story(page, id);
    const guide = page.locator("article.aq-prose");
    expect(await guide.locator("h2").count(), id).toBeGreaterThan(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), id).toBe(320);
    const links = await guide.locator("a").evaluateAll((all) => all.map((link) => link.getAttribute("href")!));
    for (const href of links) {
      if (href.startsWith("https://")) continue;
      const target = /^\.\/\?path=\/story\/([\w-]+)/.exec(href);
      if (target) expect(entries, id + " links to " + href).toHaveProperty(target[1]!);
      else await expect(page.locator(`[id="${href.slice(1)}"]`), id + " links to " + href).toHaveCount(1);
    }
  }
});

test("the pages of the guide set what they say alike", async ({ page }) => {
  test.setTimeout(120000);
  const { entries } = (await (await page.request.get("/index.json")).json()) as { entries: Record<string, object> };
  // The localized screens are examples from top to bottom.
  const ids = Object.keys(entries).filter((id) =>
    /^(start-here|foundations|patterns|workflows-(?!localized))/.test(id),
  );
  expect(ids.length).toBeGreaterThan(35);
  // These have a tip, a pair of advice, alternatives, parts and types between them.
  const components = [
    "actions-button",
    "inputs-checkbox",
    "navigation-tabs",
    "data-display-datatable",
    "overlays-menu",
  ];
  const looks: Record<string, string[]> = {};
  const look = (root: string) =>
    page.locator(root).evaluate((main) => {
      // What people use or look up, and samples of other text. An explanation can stand in a frame with its samples.
      const used = [
        ".example, .guide-preview, .guide-links, .aq-snippet, .conversation-example, .mantine-Card-root",
        "table, .component-list, :has(+ .component-list), .role-list, .motion-list, .mantine-SimpleGrid-root",
        ".plate article, .plate :not(.aq-prose, .aq-prose *), #storybook-root [lang]",
      ].join();
      const said = (tag: string) => [...main.querySelectorAll(tag)].filter((node) => !node.closest(used));
      const color = getComputedStyle(main).color;
      const paragraphs = said("p, li").map((node) => {
        const style = getComputedStyle(node);
        // Firefox keeps a line height in sixtieths of a pixel.
        const line = Math.round(parseFloat(style.lineHeight) * 10) / 10;
        return `Text ${style.fontSize}/${line}px${style.color === color ? "" : ` in ${style.color}`}`;
      });
      const headings = said("h2").map((node) => {
        const { fontSize, marginBlockEnd } = getComputedStyle(node);
        return `Heading ${fontSize}, ${marginBlockEnd} below`;
      });
      return [...new Set([...paragraphs, ...headings])].toSorted();
    });
  for (const id of ids) {
    await story(page, id);
    looks[id] = await look("#storybook-root");
  }
  for (const name of components) {
    const id = `components-${name}--docs`;
    await page.goto("/iframe.html?viewMode=docs&externalAudit=1&id=" + id);
    await expect(page.locator(".reference table").first()).toBeVisible();
    // The words about a part or a type are on the page once it is open.
    for (const part of await page.locator(".guide-parts summary, .guide-types summary").all()) await part.click();
    looks[id] = await look("#storybook-docs");
  }
  const expected = looks["start-here--getting-started"]!;
  expect(expected).toEqual([expect.stringMatching(/^Heading .* 12px below$/), "Text 17px/29.2px"]);
  // A short page may have no heading of its own.
  for (const [id, found] of Object.entries(looks)) expect.soft(expected, id).toEqual(expect.arrayContaining(found));
  expect(looks["patterns--focus"]).toEqual(["Text 17px/29.2px"]);
});

test("a guide shows its samples, tables and repository files", async ({ page }) => {
  await story(page, "start-here--integration");
  await expect(page.getByRole("link", { name: "Server rendering", exact: true })).toHaveAttribute(
    "href",
    /story\/start-here--server-rendering/,
  );
  await expect(page.getByRole("link", { name: "Customization", exact: true })).toHaveAttribute(
    "href",
    /story\/start-here--customization/,
  );
  await expect(page.getByRole("table").filter({ hasText: "forced-color-adjust" })).toBeVisible();
  await page.getByRole("link", { name: "script for browser-only applications" }).click();
  await expect(page.getByRole("heading", { name: "Avoid a light flash" })).toBeInViewport();
  await story(page, "start-here--server-rendering");
  await expect(page.locator(".aq-snippet").filter({ hasText: "TSX" }).first()).toContainText("AppearanceScript");
  await expect(page.getByText("fixtures/next/proxy.ts", { exact: true })).toBeVisible();
  await story(page, "start-here--customization");
  await expect(page.getByRole("heading", { name: "Change shared sizes in CSS" })).toBeVisible();
  // A table takes the page, while the text keeps its reading width.
  await story(page, "start-here--state");
  const [table, text] = await Promise.all(
    ["main table", "main article p"].map((selector) => page.locator(selector).first().boundingBox()),
  );
  expect(table!.width).toBeGreaterThan(text!.width + 200);
  await story(page, "start-here--workflows");
  await expect(page.getByRole("link", { name: "Station records" })).toHaveAttribute(
    "href",
    /story\/workflows-station-records--overview/,
  );
  await page.getByRole("link", { name: "A chat with a model" }).click();
  await expect(page.getByRole("heading", { name: "AI conversation" })).toBeInViewport();
  await expect(page.getByRole("link", { name: "Building a conversation" })).toHaveAttribute(
    "href",
    /story\/start-here--conversation/,
  );
});

test("a link to a place on the same page stays in the catalog", async ({ page }) => {
  const frame = page.frameLocator("#storybook-preview-iframe");
  for (const [path, name, hash] of [
    ["story/foundations--customization", "Who can see this collection?", "sharing"],
    ["story/start-here--integration", "script for browser-only applications", "avoid-a-light-flash"],
    ["docs/components-navigation-anchor--docs", "Read the survey", "survey"],
  ] as const) {
    await page.goto("/?path=/" + path);
    const link = frame.getByRole("link", { name, exact: true });
    await link.press("Enter");
    await expect.poll(() => link.evaluate(() => location.hash), path).toBe("#" + hash);
    expect(page.url()).toContain("?path=/" + path);
  }
});

// One test for each group, because opening every guide in one takes WebKit close to the time limit.
for (const group of ["start-here", "foundations", "patterns"]) {
  test(`links in the guides of ${group} keep the settings of the toolbar`, async ({ page }) => {
    test.setTimeout(60000);
    const settings = "&globals=appearance:dark;accent:rose;direction:ltr";
    const { entries } = (await (await page.request.get("/index.json")).json()) as { entries: Record<string, object> };
    let count = 0;
    for (const id of Object.keys(entries).filter((entry) => entry.startsWith(`${group}--`))) {
      await page.goto(`/iframe.html?viewMode=story&externalAudit=1&id=${id}${settings}`);
      await expect(page.locator("#storybook-root")).toHaveAttribute("data-completed", id, { timeout: 10000 });
      const links = await page
        .locator('main a[href^="./?path="]')
        .evaluateAll((all) => all.map((link) => link.getAttribute("href")!));
      count += links.length;
      const lost = links.filter((href) => !href.endsWith(settings));
      expect.soft(lost, id).toEqual([]);
    }
    expect(count).toBeGreaterThan(0);
  });
}
