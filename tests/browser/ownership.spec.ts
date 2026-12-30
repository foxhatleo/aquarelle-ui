import { expect, test } from "@playwright/test";

import { story } from "./story.js";
test("State ownership", async ({ page }) => {
  await story(page, "workflows-state-ownership--overview");
  const next = page.getByRole("button", { name: /Submit$/ });
  await next.click();
  await expect(page.getByText("Verify the sampling time.", { exact: true })).toBeVisible();
  await expect(page.getByRole("alert")).toContainText("Verify the time");
  await page.getByLabel("Time verified").check();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await next.click();
  await expect(page.getByText("The record is ready.", { exact: true })).toBeVisible();
  // The step is still there, so it keeps focus. So does the checkbox.
  await expect(next).toBeFocused();
  await page.getByLabel("Time verified").press("Space");
  await expect(page.getByLabel("Time verified")).toBeFocused();
  await expect(page.getByText("The record is ready.", { exact: true })).toBeHidden();
  await expect(page.getByText("Verify the sampling time.", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Site details" }).focus();
  await expect(page.getByText("Three metres above sea level.", { exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByText("Three metres above sea level.", { exact: true })).toBeHidden();
  await expect(page.getByRole("button", { name: "UTC" })).toHaveCount(0);
  await page.getByText("UTC", { exact: true }).filter({ visible: true }).focus();
  await expect(page.getByRole("tooltip", { name: "Coordinated Universal Time" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("tooltip")).toBeHidden();
  const trigger = page.getByRole("button", { name: "Show record" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toContainText("North Jetty read 16 cm at 06:00 UTC.");
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
});

test("a record can be checked, submitted and followed by another with the keyboard", async ({ page }) => {
  await story(page, "workflows-state-ownership--overview");
  const press = (name: string) => page.getByRole("button", { name, exact: true }).press("Enter");
  const check = page.getByText("Verify the sampling time.", { exact: true });
  const ready = page.getByText("The record is ready.", { exact: true });
  const verified = page.getByLabel("Time verified");
  await press("Continue");
  await expect(page.getByRole("alert")).toContainText("Verify the time before continuing.");
  await expect(page.getByRole("button", { name: "Continue" })).toBeFocused();
  await expect(check).toBeVisible();
  await verified.press("Space");
  // Each button leaves with its step. Focus on the first words of the next one reads them and cannot press again.
  await press("Continue");
  await expect(ready).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(ready).toBeVisible();
  await press("Back");
  await expect(check).toBeFocused();
  await expect(verified).toBeChecked();
  await press("Continue");
  await press("Submit record");
  const done = page.getByText("Record submitted", { exact: true });
  await expect(done).toBeVisible();
  await expect(page.locator(":focus")).toHaveText("Record submitted");
  // Nothing on the page can quietly take a submission back.
  await expect(verified).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Check$/ })).toHaveAttribute("tabindex", "-1");
  await page.getByText("Check", { exact: true }).click({ force: true });
  await expect(done).toBeVisible();
  await press("Review another record");
  await expect(check).toBeFocused();
  await expect(verified).not.toBeChecked();
});
