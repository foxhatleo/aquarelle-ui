import { expect, test } from "@playwright/test";

import { story } from "./story.js";

test("code entry names each cell", async ({ page }) => {
  await story(page, "components-inputs-pininput--playground");
  await expect(page.getByRole("group", { name: "Survey code (4 digits)" })).toBeVisible();
  for (const index of [1, 2, 3, 4]) {
    await expect(page.getByRole("textbox", { name: "Digit " + index + " of 4" })).toBeVisible();
  }
});

test("a group of choices takes the label of a field", async ({ page }) => {
  const look = (element: Element) => {
    const { fontFamily, fontSize, fontWeight, lineHeight, marginBottom, color } = getComputedStyle(element);
    return { fontFamily, fontSize, fontWeight, lineHeight, marginBottom, color };
  };
  await story(page, "patterns--choices");
  const field = await page.locator("label", { hasText: "Starting point" }).evaluate(look);
  expect(await page.getByText("Habitat", { exact: true }).evaluate(look)).toEqual(field);
  for (const [id, label] of [
    ["chipgroup", "Habitat"],
    ["rating", "Visibility"],
    ["pininput", "Survey code (4 digits)"],
  ] as const) {
    await story(page, `components-inputs-${id}--playground`);
    await expect(page.getByRole("group", { name: label, exact: true })).toBeVisible();
    expect(await page.getByText(label, { exact: true }).evaluate(look), id).toEqual(field);
    // A wrapper gives its ID to every input of Mantine inside, so a label for several inputs stands alone.
    const ids = await page.locator("[id]").evaluateAll((nodes) => nodes.map((node) => node.id));
    expect(ids.filter((name, index) => ids.indexOf(name) !== index)).toEqual([]);
  }
});

test("the action pattern demonstrates a decision and restores focus after dismissal", async ({ page }) => {
  await story(page, "patterns--actions");
  await page.getByRole("button", { name: "Add to survey" }).press("Enter");
  await expect(page.getByRole("button", { name: "Remove from survey" })).toBeVisible();
  const toggle = page.getByRole("button", { name: "Read field notes" });
  await toggle.press("Enter");
  await page.getByRole("button", { name: "Dismiss note" }).press("Enter");
  await expect(toggle).toBeFocused();
});

test("a custom picker continues the tab order from its button and leaves its dialog open", async ({ page }) => {
  await story(page, "components-inputs-combobox--inside-modal");
  const dialog = page.getByRole("dialog", { name: "Edit reading" });
  const target = dialog.getByRole("combobox", { name: "Station" });
  const search = page.getByRole("combobox", { name: "Find a station" });
  // The list sits at the end of the page, but the next stop is the one after the button.
  for (const [key, next] of [
    ["Tab", dialog.getByRole("button", { name: "Close" })],
    ["Escape", target],
  ] as const) {
    await target.focus();
    await page.keyboard.press("Enter");
    await expect(search).toBeFocused();
    await page.keyboard.press(key);
    await expect(next).toBeFocused();
    await expect(search).toBeHidden();
    await expect(dialog).toBeVisible();
  }
});
