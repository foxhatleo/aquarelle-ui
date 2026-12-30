import { expect, test } from "@playwright/test";

import inventory from "../../apps/storybook/src/catalog/inventory.json" with { type: "json" };
import { story } from "./story.js";

const components = Object.values(inventory.groups).flat();

test("the introduction says what Aquarelle is and leads to its parts", async ({ page }) => {
  await story(page, "start-here--introduction");
  const summary = page.getByText(/design system built on Mantine/);
  await expect(summary).toContainText(components.length + " documented components");
  await expect(page.getByText(/development preview|not on npm/i)).toHaveCount(0);
  for (const [name, target] of [
    ["Get started", "start-here--getting-started"],
    ["Browse components", "start-here--component-index"],
    ["Components", "start-here--component-index"],
    ["Foundations", "foundations--color"],
    ["Patterns", "patterns--actions"],
    ["Workflows", "workflows-"],
  ] as const)
    await expect(page.getByRole("link", { name, exact: true })).toHaveAttribute("href", new RegExp("/" + target));
});

test("the first code on Getting started renders a component", async ({ page }) => {
  await story(page, "start-here--getting-started");
  const code = page.locator("main pre").first();
  await expect(code).toContainText('import "@aquarelle-ui/react/styles.css"');
  await expect(code).toContainText("<AquarelleProvider");
  await expect(code).toContainText("<Button>");
});

test("Getting started links to the hosted notices and a private reporting address", async ({ page }) => {
  await story(page, "start-here--getting-started");
  const contact = page.getByRole("link", { name: "aquarelle-ui@d.leoliang.com" });
  await expect(contact).toHaveAttribute("href", "mailto:aquarelle-ui@d.leoliang.com");
  const notices = page.getByRole("link", { name: "third-party notices" });
  await notices.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("body")).toContainText("@mantine/core");
  await expect(page.locator("body")).toContainText("@phosphor-icons/react");
});

test("the component index finds components by the names other systems use", async ({ page }) => {
  await story(page, "start-here--component-index");
  const list = page.getByRole("main").getByRole("listitem");
  await expect(list).toHaveCount(components.length);
  const search = page.getByRole("searchbox", { name: "Find a component" });
  for (const [word, name] of [
    ["toast", "NotificationQueue"],
    ["snackbar", "NotificationQueue"],
    ["spinner", "Loader"],
    ["combobox", "AsyncChoice"],
    ["toggle", "Switch"],
    ["banner", "Alert"],
    ["dialog", "Modal"],
    ["dialog", "Drawer"],
    ["sidebar", "AppShell"],
    ["Remote Select", "AsyncChoice"],
    // Words of the description count as well.
    ["unknown duration", "Loader"],
  ] as const) {
    await search.fill(word);
    await expect.soft(page.getByRole("link", { name, exact: true }), word).toHaveAttribute("href", /--docs/);
    expect(await list.count(), word).toBeLessThan(12);
  }
  await search.fill("teleporter");
  await expect(page.getByRole("status")).toHaveText("0 components");
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(search).toBeFocused();
  await expect(page.getByRole("status")).toHaveText(components.length + " components");
});

test("the component index describes every component within a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await story(page, "start-here--component-index");
  const texts = await page.getByRole("main").getByRole("listitem").locator("p").allTextContents();
  expect(texts.filter((text) => text.length > 20)).toHaveLength(components.length);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
