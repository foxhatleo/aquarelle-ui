import { expect, test, type Page } from "@playwright/test";

import { leftOf, story } from "./story.js";

const open = async (page: Page, title: string) => {
  await page.getByRole("button", { name: "Review " + title }).click();
  const panel = page.getByRole("dialog", { name: title });
  await expect(panel).toBeVisible();
  return panel;
};

test("a record is found by its number and station as well as its title", async ({ page }) => {
  await story(page, "examples--review-queue");
  const search = page.getByRole("searchbox", { name: "Find by title, record or station" });
  const rows = page.getByRole("table").getByRole("rowheader");
  await expect(page.getByRole("columnheader", { name: "Record", exact: true })).toBeVisible();
  for (const [term, titles] of [
    ["nw-023", ["Wintering birds"]],
    ["Reef", ["Wintering birds", "After the spring tides"]],
    ["dawn", ["The channel at dawn"]],
  ] as const) {
    await search.fill(term);
    await expect(rows).toHaveCount(titles.length);
    await expect(rows).toContainText(titles);
  }
  await search.fill("Herons");
  await expect(
    page.getByText("Try another title, record number or station.", { exact: true }).filter({ visible: true }),
  ).toBeVisible();
});

test("the reviewer sees the evidence, with the main action last", async ({ page }) => {
  await story(page, "examples--review-queue");
  const panel = await open(page, "Wintering birds");
  for (const text of ["NW-023", "Reef", "Ines Duarte", "16 March 2027"])
    await expect(panel.getByRole("cell", { name: text, exact: true })).toBeVisible();
  await expect(panel.getByText(/brent geese/).last()).toBeVisible();
  const [changes, approve] = await Promise.all(
    ["Request changes", "Approve"].map((name) => panel.getByRole("button", { name, exact: true }).boundingBox()),
  );
  expect(changes!.y).toBe(approve!.y);
  expect(changes!.x + changes!.width).toBeLessThan(approve!.x);
});

test("a request for changes needs a note, and keeps it", async ({ page }) => {
  await story(page, "examples--review-queue");
  let panel = await open(page, "Wintering birds");
  const request = panel.getByRole("button", { name: "Request changes" });
  const note = panel.getByRole("textbox", { name: "Note for the observer" });
  await request.click();
  await expect(note).toBeFocused();
  await expect(note).toHaveAccessibleDescription(/Say what the observer should change\./);
  await note.fill("Add the start and end of the count.");
  await expect(note).not.toHaveAttribute("aria-invalid", "true");
  // An unfinished note survives closing the panel.
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  panel = await open(page, "Wintering birds");
  await expect(note).toHaveValue("Add the start and end of the count.");
  await request.click();
  await expect(panel).toHaveCount(0);
  await expect(page.getByText("Changes requested for Wintering birds.", { exact: true })).toBeVisible();
  await expect(
    page.getByText("4 records in total, 2 pending, 1 approved and 1 with changes requested", { exact: true }),
  ).toBeVisible();
  const view = page.getByRole("button", { name: "View Wintering birds" });
  await expect(view).toBeFocused();
  await view.press("Enter");
  panel = page.getByRole("dialog", { name: "Wintering birds" });
  await expect(panel.getByText("Add the start and end of the count.")).toBeVisible();
  await expect(panel.getByRole("button", { name: "Approve", exact: true })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  // Undo brings the note back into its field.
  await page.getByRole("button", { name: "Undo" }).press("Enter");
  await expect(page.getByText("4 records in total, 3 pending and 1 approved", { exact: true })).toBeVisible();
  await open(page, "Wintering birds");
  await expect(note).toHaveValue("Add the start and end of the count.");
});

test("undo makes the record pending again and returns focus to its row", async ({ page }) => {
  await story(page, "examples--review-queue");
  const review = page.getByRole("button", { name: "Review Wintering birds" });
  const undo = page.getByRole("button", { name: "Undo" });
  const table = page.getByRole("table");
  const top = await table.evaluate((el) => el.getBoundingClientRect().top);
  let panel = await open(page, "Wintering birds");
  await panel.getByRole("button", { name: "Approve", exact: true }).click();
  await expect(page.getByText("Wintering birds approved.", { exact: true })).toBeVisible();
  await expect(panel).toHaveCount(0);
  expect(await table.evaluate((el) => el.getBoundingClientRect().top)).toBe(top);
  await undo.press("Enter");
  await expect(review).toBeFocused();
  await expect(undo).toHaveCount(0);
  await expect(page.getByText("4 records in total, 3 pending and 1 approved", { exact: true })).toBeVisible();
  await expect(page.getByText("Wintering birds is pending again.", { exact: true })).toBeVisible();

  // Its row can be filtered out by then.
  panel = await open(page, "Wintering birds");
  await panel.getByRole("button", { name: "Approve", exact: true }).click();
  await expect(panel).toHaveCount(0);
  await page.getByRole("searchbox").fill("dawn");
  await undo.click();
  await expect(page.getByRole("searchbox")).toBeFocused();
  await expect(page.getByText("4 records in total, 3 pending and 1 approved", { exact: true })).toBeVisible();
});

test("closing a panel that already leaves keeps its decision", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await story(page, "examples--review-queue");
  const panel = await open(page, "Wintering birds");
  // The second click lands before the panel has moved away.
  await panel.evaluate(async (dialog) => {
    const buttons = [...dialog.querySelectorAll("button")];
    buttons.find((button) => button.textContent === "Approve")!.click();
    await new Promise((resolve) => setTimeout(resolve));
    dialog.querySelector<HTMLElement>(".mantine-Drawer-close")!.click();
  });
  await expect(panel).toHaveCount(0);
  await expect(page.getByText("Wintering birds approved.", { exact: true })).toBeVisible();
  await expect(page.getByText("4 records in total, 2 pending and 2 approved", { exact: true })).toBeVisible();
});

test("the queue and the panel fit a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await story(page, "examples--review-queue");
  await expect(page.getByRole("rowheader", { name: /Wintering birds/ })).toContainText("NW-023");
  const panel = await open(page, "Wintering birds");
  await expect(panel.getByRole("button", { name: "Approve", exact: true })).toBeInViewport({ ratio: 1 });
  expect(await panel.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("the evidence keeps units and dates in order on a right-to-left page", async ({ page }) => {
  await page.goto("/iframe.html?viewMode=story&externalAudit=1&id=examples--review-queue&globals=direction:rtl");
  const panel = await open(page, "The channel at dawn");
  for (const [value, first, last] of [
    ["1.2 m", "1.2", "m"],
    ["7.4 °C", "7.4", "°C"],
    ["14 March 2027", "14", "2027"],
  ] as const) {
    const cell = panel.getByRole("cell", { name: value, exact: true });
    expect.soft(await leftOf(cell, first), value).toBeLessThan(await leftOf(cell, last));
  }
});
