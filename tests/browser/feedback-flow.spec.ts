import { readFileSync } from "node:fs";

import { expect, test, type Page } from "@playwright/test";

import { story } from "./story.js";
test("Motion and feedback", async ({ page }) => {
  await story(page, "workflows-motion-and-feedback--overview");
  const button = page.getByRole("button", { name: "Three sources" });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await button.click();
  const panel = page.locator(".aq-reveal").first();
  await expect(panel).toHaveAttribute("data-visible", "true");
  await button.press("Enter");
  await button.press("Enter");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(panel).toHaveCSS("transition-duration", "0s");
  await page.getByRole("button", { name: "Archive note" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText("Archive", { exact: true })).toBeVisible();
  await page.setViewportSize({ width: 360, height: 760 });
  const row = page.getByRole("list", { name: "Field note updates" });
  const undo = row.getByRole("button", { name: "Undo" });
  const close = row.getByRole("button", { name: /Dismiss/ });
  const offset = async () => Math.abs((await undo.boundingBox())!.y - (await close.boundingBox())!.y);
  await expect.poll(offset).toBeLessThan(8);
  await page.clock.install();
  await undo.press("Enter");
  await expect(row).toContainText("Field note restored");
  await expect(page.getByRole("button", { name: "Archive note" })).toBeVisible();
  await close.press("Enter");
  await page.getByRole("button", { name: "Save local copies" }).click();
  const local = row;
  await expect(local).not.toContainText("No notifications");
  await expect(local.getByRole("listitem")).toHaveCount(2);
  const dismiss = local.getByRole("button").first();
  await dismiss.focus();
  await page.clock.fastForward(7000);
  await expect(dismiss).toBeFocused();
  await page.getByRole("button", { name: "Save local copies" }).focus();
  await page.mouse.move(0, 0);
  await page.clock.runFor(7000);
  await expect(local.getByRole("listitem")).toHaveCount(0);
});
test("feature transitions work without inline style attributes", async ({ page }) => {
  await story(page, "workflows-motion-and-feedback--overview");
  const html = await page
    .locator(".aq-reveal")
    .first()
    .evaluate((el) => el.outerHTML);
  const css = readFileSync("packages/react/dist/features.css", "utf8");
  await page.route("**/motion-test", (route) =>
    route.fulfill({
      contentType: "text/html",
      headers: {
        "Content-Security-Policy": "default-src 'none'; style-src 'nonce-aW5zcGVjdA=='; style-src-attr 'none'",
      },
      body: '<style nonce="aW5zcGVjdA==">' + css + "</style>" + html,
    }),
  );
  await page.goto("/motion-test");
  const panel = page.locator(".aq-reveal");
  await expect(panel).toBeHidden();
  await panel.evaluate((el) => {
    el.removeAttribute("inert");
    el.removeAttribute("aria-hidden");
    el.setAttribute("data-visible", "true");
  });
  await expect(panel).toBeVisible();
  // The content is free to use them, as the List here does for its size.
  await expect(page.locator(".aq-reveal[style], .aq-reveal > [style]")).toHaveCount(0);
});

test("the page of NotificationQueue raises a notice and shows how", async ({ page }) => {
  await page.clock.install();
  await page.goto("/iframe.html?viewMode=docs&externalAudit=1&id=components-feedback-notificationqueue--docs");
  const notices = page.getByRole("list", { name: "Survey updates" });
  await page.getByRole("button", { name: "Save note" }).press("Enter");
  await expect(notices).toContainText("Note saved");
  await page.clock.runFor(7000);
  await expect(notices.getByText("Note saved")).toHaveCount(0);
  // An action keeps the notice until someone answers it.
  await page.getByRole("button", { name: "Archive note" }).press("Enter");
  await page.clock.runFor(60000);
  await expect(notices).toContainText("Note archived");
  await notices.getByRole("button", { name: "Undo" }).press("Enter");
  await expect(notices).toContainText("Note restored");
  const code = page.getByRole("tabpanel");
  await expect(code).toContainText("push(");
  await expect(code).toContainText('import { useRef } from "react"');
  await expect(code).toContainText("type NotificationHandle");
  await page
    .locator(".guide-types summary")
    .filter({ hasText: /^Notice$/ })
    .click();
  const fields = page.getByRole("table", { name: "Notice", exact: true }).getByRole("rowheader");
  for (const field of ["action", "timeout", "tone"])
    await expect(fields.filter({ hasText: new RegExp("^" + field) })).toBeVisible();
  await expect(page.getByRole("link", { name: "See it in Motion and feedback" })).toHaveAttribute(
    "href",
    /workflows-motion-and-feedback--overview/,
  );
});

/** A dialog moves focus to Cancel just after it opens. Until then, Enter meant for another button can press Cancel. */
const settled = (page: Page) => expect(page.getByRole("dialog").getByRole("button", { name: "Cancel" })).toBeFocused();

test("dismissing undo leaves a durable restore action", async ({ page }) => {
  await story(page, "workflows-motion-and-feedback--overview");
  await page.getByRole("button", { name: "Archive note" }).press("Enter");
  await expect(page.getByRole("button", { name: "Restore note" })).toBeFocused();
  await page.getByRole("button", { name: /Dismiss Field note/ }).click();
  await page.getByRole("button", { name: "Restore note" }).press("Enter");
  await expect(page.getByRole("button", { name: "Archive note" })).toBeFocused();
  const notices = page.getByRole("list", { name: "Field note updates" });
  await expect(notices.getByText("Field note restored", { exact: true })).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "Success Field note restored" })).toHaveCount(1);
});

test("deleting asks first and leaves nothing that could bring the note back", async ({ page }) => {
  await story(page, "workflows-motion-and-feedback--overview");
  const remove = page.getByRole("button", { name: "Delete permanently" });
  const restore = page.getByText("Restore note", { exact: true });
  const undo = page.getByText("Undo", { exact: true });
  await expect(remove).toHaveCount(0);
  await page.getByRole("button", { name: "Archive note" }).press("Enter");
  await expect(undo).toBeVisible();
  await remove.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Delete this note permanently?" });
  await settled(page);
  await dialog.getByRole("button", { name: "Cancel" }).press("Enter");
  await expect(dialog).toHaveCount(0);
  await expect(remove).toBeFocused();
  await expect(undo).toBeVisible();

  await page.clock.install();
  await remove.press("Enter");
  await settled(page);
  await page.clock.pauseAt(Date.now() + 60_000);
  await dialog.getByRole("button", { name: "Delete", exact: true }).press("Enter");
  // The note is on its way out, so neither way back may work any more.
  await expect(undo).toHaveCount(0);
  await expect(page.locator("button").filter({ has: restore })).toBeDisabled();
  await page.clock.resume();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText("Note deleted.", { exact: true }).filter({ visible: true })).toBeFocused();
  for (const way of [restore, undo, remove, page.getByRole("button", { name: "Three sources" })])
    await expect(way).toHaveCount(0);
});

/** Delete the note, wait until the dialog offers a way out, and take it. */
async function hideDeletion(page: Page) {
  await story(page, "workflows-motion-and-feedback--slow-deletion");
  await page.getByRole("button", { name: "Archive note" }).press("Enter");
  await page.clock.install();
  const remove = page.getByRole("button", { name: "Delete permanently" });
  await remove.press("Enter");
  await settled(page);
  await page.clock.pauseAt(Date.now() + 60_000);
  await page.getByRole("dialog").getByRole("button", { name: "Delete", exact: true }).press("Enter");
  await page.clock.runFor(5100);
  await page.getByRole("button", { name: "Hide dialog" }).press("Enter");
  // The dialog leaves with a transition that also follows the paused clock.
  await page.clock.runFor(500);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(remove).toBeFocused();
}

test("a slow deletion can be hidden, and its result takes the place of the buttons", async ({ page }) => {
  await hideDeletion(page);
  await expect(page.getByRole("button", { name: "Restore note" })).toBeDisabled();
  await expect(page.getByText("Undo", { exact: true })).toHaveCount(0);
  await page.clock.runFor(3000);
  await expect(page.getByText("Note deleted.", { exact: true }).filter({ visible: true })).toBeFocused();
  await expect(page.getByRole("list", { name: "Field note updates" }).getByRole("listitem")).toHaveCount(0);
});

test("a slow deletion does not take focus from a reader who has moved on", async ({ page }) => {
  await hideDeletion(page);
  const source = page.getByText("View source", { exact: true });
  await source.focus();
  await page.clock.runFor(3000);
  await expect(page.getByText("Note deleted.", { exact: true }).filter({ visible: true })).toBeVisible();
  await expect(source).toBeFocused();
  await expect(page.getByRole("status").filter({ hasText: "Success Field note deleted" })).toHaveCount(1);
});

test("a notice stays long enough to read", async ({ page }) => {
  await story(page, "workflows-motion-and-feedback--overview");
  const saved = page.getByRole("list", { name: "Field note updates" }).getByText("Readings saved", { exact: true });
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 60_000);
  await page.getByRole("button", { name: "Save local copies" }).click();
  await expect(saved).toBeVisible();
  await page.clock.runFor(5000);
  await expect(saved).toBeVisible();
  await page.clock.runFor(1500);
  await expect(saved).toHaveCount(0);
});

test("the numbers of the sources start at the edge of the panel", async ({ page }) => {
  await story(page, "workflows-motion-and-feedback--overview");
  await page.getByRole("button", { name: "Three sources" }).click();
  const list = page.locator(".aq-reveal ol");
  const indent = await list.evaluate((ol) => {
    const style = getComputedStyle(ol);
    const probe = ol.appendChild(document.createElement("li"));
    probe.style.inlineSize = "var(--list-marker-gap)";
    const gap = probe.getBoundingClientRect().width;
    probe.remove();
    return { gap, padding: parseFloat(style.paddingInlineStart) };
  });
  expect(indent.gap).toBeGreaterThan(0);
  expect(indent.padding).toBe(indent.gap);
});

test("a slow confirmation can be hidden without losing the pending write or its error", async ({ page }) => {
  await story(page, "components-feedback-confirmdialog--slow");
  await page.clock.install();
  const trigger = page.getByRole("button", { name: "Delete observation" });
  const dialog = page.getByRole("dialog");
  const remove = dialog.getByRole("button", { name: "Delete", exact: true });
  await trigger.press("Enter");
  await settled(page);
  await remove.press("Enter");
  await page.keyboard.press("Escape");
  await expect(remove).toBeDisabled();
  await page.clock.fastForward(5100);
  await dialog.getByRole("button", { name: "Hide dialog" }).press("Enter");
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await trigger.press("Enter");
  await expect(remove).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await page.getByRole("button", { name: "Simulate failure" }).click();
  await expect(page.getByRole("alert")).toContainText("No connection. The observation is still in your list.");
  await trigger.press("Enter");
  await settled(page);
  await expect(remove).toBeEnabled();
  await remove.press("Enter");
  await expect(remove).toBeDisabled();
  await page.clock.fastForward(5100);
  await dialog.getByRole("button", { name: "Hide dialog" }).press("Enter");
  await page.getByRole("button", { name: "Simulate success" }).click();
  await expect(page.getByText("Deleted.", { exact: true })).toBeVisible();
  await expect(page.getByText("Deleting observation…", { exact: true })).toHaveCount(0);
  await expect(dialog).toHaveCount(0);
  await trigger.press("Enter");
  await expect(remove).toBeDisabled();
  await expect(dialog.getByText("Complete", { exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await trigger.press("Enter");
  await expect(remove).toBeEnabled();
});
