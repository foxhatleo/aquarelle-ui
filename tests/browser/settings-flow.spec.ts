import { expect, test, type Page } from "@playwright/test";

import { story } from "./story.js";

const survey = "workflows-survey-settings--overview";
/** The month of a date, which also takes a whole one. */
const firstPart = (page: Page, date: string) => page.getByRole("spinbutton", { name: date + " month" });
const addFile = (page: Page, name: string) =>
  page.locator(".aq-uploads input").setInputFiles({ name, mimeType: "text/csv", buffer: Buffer.from("12") });
test("Survey settings", async ({ page }) => {
  await story(page, "workflows-survey-settings--overview");
  const submit = page.getByRole("button", { name: "Save changes" });
  await submit.click();
  await expect(page.getByRole("region", { name: "Check the following fields" })).toBeFocused();
  await page.getByRole("link", { name: "Enter a survey name." }).click();
  const title = page.getByRole("textbox", { name: "Survey name" });
  await expect(title).toBeFocused();
  await title.fill("North basin");
  const from = firstPart(page, "From");
  await expect(from).toHaveValue("03");
  await firstPart(page, "Through").fill("2027-03-12");
  await submit.click();
  await expect(page.getByRole("link", { name: "Through must be on or after 13 March 2027." })).toBeVisible();
  await firstPart(page, "Through").fill("2027-03-14");
  await submit.click();
  await expect(page.getByText("Schedule saved", { exact: true })).toBeVisible();
  const search = page.getByRole("searchbox");
  await search.fill("s");
  await search.fill("north");
  expect(await page.locator("form").evaluate((form) => new FormData(form as HTMLFormElement).get("station"))).toBe(
    "East Bank",
  );
  await expect(page.getByRole("radio", { name: "North Jetty" })).toBeVisible();
  await addFile(page, "march.csv");
  await page.getByRole("button", { name: /Cancel.*march/ }).click();
  await page.getByRole("button", { name: /Retry.*march/ }).click();
  await expect(page.locator(".aq-uploads output")).toHaveText("march.csv: Complete");
  await expect(page.getByRole("radio")).toHaveCount(1);
  await expect(page.getByText("Unsaved changes", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Discard changes" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Discard", exact: true }).click();
  await expect(title).toHaveValue("North basin");
  await expect(page.getByText("march.csv", { exact: true })).toHaveCount(0);
});

test("survey status follows data edits, and corrected dates clear the message beside the field", async ({ page }) => {
  await story(page, "workflows-survey-settings--overview");
  const submit = page.getByRole("button", { name: "Save changes" });
  const from = firstPart(page, "From");
  const through = firstPart(page, "Through");
  const saved = page.getByText("Schedule saved", { exact: true });
  await page.getByRole("textbox", { name: "Survey name" }).fill("May");
  await submit.click();
  await expect(saved).toBeVisible();
  await page.getByRole("searchbox").fill("north");
  // North Jetty is already in the old results and moves when the other stations disappear.
  const stations = page.getByRole("radiogroup", { name: "Station" });
  await expect(stations.getByRole("radio")).toHaveCount(1);
  await expect(stations).toHaveAttribute("aria-busy", "false");
  await expect(saved).toBeVisible();
  await stations.getByRole("radio", { name: "North Jetty" }).check();
  await expect(saved).toBeHidden();
  await submit.click();
  await expect(saved).toBeVisible();
  await from.clear();
  await expect(saved).toBeHidden();
  await submit.click();
  await page.getByRole("link", { name: "Enter the first sampling day." }).click();
  await expect(from).toBeFocused();
  await from.fill("2027-03-14");
  await expect(page.getByRole("link", { name: "Sampling period fixed" })).toBeVisible();
  await expect(from).not.toHaveAttribute("aria-invalid", "true");
  await expect(through).not.toHaveAttribute("aria-invalid", "true");
});

test("a new survey can be submitted, and a saved one waits for a change", async ({ page }) => {
  await story(page, survey);
  const save = page.getByRole("button", { name: "Save changes" });
  const discard = page.getByRole("button", { name: "Discard changes" });
  const title = page.getByRole("textbox", { name: "Survey name" });
  await expect(save).not.toHaveAttribute("aria-disabled", "true");
  await title.press("Enter");
  await expect(page.getByRole("region", { name: "Check the following fields" })).toBeFocused();
  await title.fill("May count");
  // Keep the simulated save pending until both the message and the button have been checked.
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 60000);
  await save.press("Enter");
  await expect(page.getByText("Saving…", { exact: true })).toBeVisible();
  await expect(save).toHaveAttribute("aria-busy", "true");
  await page.clock.resume();
  await expect(page.getByText("Schedule saved", { exact: true })).toBeVisible();
  await expect(save).toBeFocused();
  for (const button of [save, discard]) await expect(button).toHaveAttribute("aria-disabled", "true");
  await title.press("Enter");
  await expect(page.getByText("Schedule saved", { exact: true })).toBeVisible();
  await title.press("s");
  for (const button of [save, discard]) await expect(button).not.toHaveAttribute("aria-disabled", "true");
});

test("discarding returns to the last save with its attachments", async ({ page }) => {
  await story(page, survey);
  const title = page.getByRole("textbox", { name: "Survey name" });
  const discard = page.getByRole("button", { name: "Discard changes" });
  const attached = page.getByRole("list", { name: "Attached files" });
  await title.fill("March count");
  await addFile(page, "march.csv");
  await expect(page.locator(".aq-uploads output")).toHaveText("march.csv: Complete");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Schedule saved", { exact: true })).toBeVisible();
  await expect(attached.getByRole("listitem")).toHaveCount(1);
  await expect(page.locator(".aq-uploads li")).toHaveCount(0);

  await title.fill("March count, second");
  await page.getByRole("radio", { name: "South Pier" }).check();
  await page.getByRole("button", { name: "Remove march.csv" }).click();
  await expect(attached).toHaveCount(0);
  await expect(page.locator(".aq-uploads input")).toBeFocused();
  await discard.press("Enter");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(title).toHaveValue("March count");
  await expect(page.getByRole("radio", { name: "East Bank" })).toBeChecked();
  await expect(attached).toContainText("march.csv");
  await expect(page.getByText("Changes discarded", { exact: true })).toBeVisible();
  await expect(discard).toBeFocused();
});

test("discarding asks first when files would be lost", async ({ page }) => {
  await story(page, survey);
  const discard = page.getByRole("button", { name: "Discard changes" });
  const dialog = page.getByRole("dialog", { name: "Discard unsaved files?" });
  const file = page.getByText("march.csv", { exact: true });
  await addFile(page, "march.csv");
  await discard.click();
  await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(discard).toBeFocused();
  await expect(file).toBeVisible();
  await discard.click();
  await dialog.getByRole("button", { name: "Discard", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(file).toHaveCount(0);
  await expect(discard).toBeFocused();
});

for (const width of [320, 1000])
  test(`the form holds still while its errors are corrected at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await story(page, survey);
    const save = page.getByRole("button", { name: "Save changes" });
    const title = page.getByRole("textbox", { name: "Survey name" });
    const from = firstPart(page, "From");
    const through = firstPart(page, "Through");
    const summary = page.getByRole("region", { name: "Check the following fields" });
    const top = () => title.evaluate((field) => field.getBoundingClientRect().top + window.scrollY);
    await from.clear();
    await save.click();
    await expect(summary.getByRole("link")).toHaveText(["Enter a survey name.", "Enter the first sampling day."]);
    const before = await top();
    await title.press("M");
    await expect(summary.getByRole("link")).toHaveText(["Survey name fixed", "Enter the first sampling day."]);
    await expect(title).not.toHaveAttribute("aria-invalid", "true");
    expect(await top()).toBe(before);
    // The period is still wrong, now at its other end.
    await from.fill("2027-03-20");
    await expect(through).toHaveAccessibleDescription("Through must be on or after 20 March 2027.");
    await expect(summary).not.toContainText("Sampling period fixed");
    expect(await top()).toBe(before);
    await from.fill("2027-03-14");
    await expect(summary.getByRole("link")).toHaveText(["Survey name fixed", "Sampling period fixed"]);
    await save.click();
    await expect(page.getByText("Schedule saved", { exact: true })).toBeVisible();
    await expect(summary).toHaveCount(0);
  });

test("a new error waits for the next attempt before it joins the summary", async ({ page }) => {
  await story(page, survey);
  const summary = page.getByRole("region", { name: "Check the following fields" });
  const through = firstPart(page, "Through");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(summary.getByRole("link")).toHaveText(["Enter a survey name."]);
  await through.fill("2027-03-10");
  await expect(through).toHaveAccessibleDescription("Through must be on or after 13 March 2027.");
  await expect(summary.getByRole("link")).toHaveText(["Enter a survey name."]);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(summary.getByRole("link")).toHaveText([
    "Enter a survey name.",
    "Through must be on or after 13 March 2027.",
  ]);
});

test("unfinished files block saving, transfer completion restores focus, and invalid files can be removed alone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await story(page, "workflows-survey-settings--overview");
  const submit = page.getByRole("button", { name: "Save changes" });
  const input = page.locator(".aq-uploads input");
  const name = "sample.2027.03.16.海港調查.السجلات-extended-filename-north-jetty.csv";
  await page.getByRole("textbox", { name: "Survey name" }).fill("March");
  await input.setInputFiles([
    { name, mimeType: "text/csv", buffer: Buffer.from("10") },
    { name: "empty.txt", mimeType: "text/plain", buffer: Buffer.alloc(0) },
  ]);
  const cancel = page.getByRole("button", { name: "Cancel " + name });
  await expect(cancel).toHaveAttribute("title", "Cancel " + name);
  await cancel.focus();
  await expect(input).toBeFocused();
  await expect(page.getByRole("progressbar")).toHaveCount(0);
  await expect(page.getByRole("listitem").filter({ hasText: "empty.txt" })).toContainText("Empty file.");
  await expect(page.getByRole("button", { name: /Retry/ })).toHaveCount(0);
  await submit.click();
  await expect(page.getByText("Schedule saved", { exact: true })).toBeHidden();
  await page.getByRole("link", { name: "Remove empty files before saving." }).click();
  await expect(input).toBeFocused();
  await expect(input).toHaveAccessibleDescription("Remove empty files before saving.");
  await page.getByRole("button", { name: "Remove empty.txt" }).click();
  await expect(input).toBeFocused();
  await expect(page.getByText(name, { exact: true })).toBeVisible();
  await submit.click();
  await expect(page.getByText("Schedule saved", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("a filtered choice retains the visible name instead of exposing its identifier", async ({ page }) => {
  await story(page, "components-inputs-asyncchoice--playground");
  const status = page.locator(".aq-options output");
  await expect(status).toHaveText("2 choices");
  await page.getByRole("radio", { name: "East Pier" }).check();
  await page.getByRole("searchbox").fill("north");
  await expect(status).toHaveText("1 choice");
  await expect(page.getByRole("radio")).toHaveCount(1);
  await expect(page.locator(".aq-options")).toContainText("Selected East Pier");
  await expect(page.locator(".aq-options")).not.toContainText("EP-02");
});

test("selection errors describe the group and its focus target without treating the search term as invalid", async ({
  page,
}) => {
  await page.goto(
    "/iframe.html?viewMode=story&externalAudit=1&id=components-inputs-asyncchoice--playground&args=error:Select%20a%20station",
  );
  const search = page.getByRole("searchbox", { name: "Find a station" });
  const group = page.getByRole("radiogroup", { name: "Destination" });
  await expect(group).toHaveAttribute("aria-invalid", "true");
  await expect(group).toHaveAccessibleDescription("Select a station");
  await expect(search).toHaveAccessibleDescription("Select a station");
  await expect(search).not.toHaveAttribute("aria-invalid", "true");
});

test("the survey section is a heading and stands further from the next block than its fields do", async ({ page }) => {
  await story(page, "workflows-survey-settings--overview");
  await expect(page.getByRole("heading", { name: "Survey details", level: 2 })).toBeVisible();
  const section = page.getByRole("group", { name: "Survey details" });
  await expect(section).toHaveAccessibleDescription(
    "Fields marked * are required. Use local dates for the monitoring station.",
  );
  const gaps = await section.evaluate((group) => {
    const box = (element: Element) => element.getBoundingClientRect();
    const [, first, second] = group.querySelectorAll(":scope > div > *");
    return {
      fields: box(second!).top - box(first!).bottom,
      sections: box(group.nextElementSibling!).top - box(group).bottom,
    };
  });
  expect(gaps.fields).toBeCloseTo(16, 0);
  expect(gaps.sections).toBeCloseTo(24, 0);
});

test("a disabled file picker looks like a disabled button in a contrast theme", async ({ browserName, page }) => {
  test.skip(browserName !== "chromium", "Chromium emulates Windows forced colors.");
  await page.emulateMedia({ forcedColors: "active" });
  await story(page, "components-forms-uploadqueue--disabled");
  const color = (element: Element) => getComputedStyle(element).color;
  const button = await page.getByRole("button", { name: "Clear all" }).evaluate(color);
  expect(await page.locator(".aq-upload-picker").evaluate(color)).toBe(button);
});

test("a rejected save keeps every edit and file, says so and can be tried again", async ({ page }) => {
  await story(page, "workflows-survey-settings--save-failed");
  const save = page.getByRole("button", { name: "Save changes" });
  const title = page.getByRole("textbox", { name: "Survey name" });
  const failure = page.getByRole("status").filter({ hasText: "Could not save. Your changes are still here." });
  await title.fill("March count");
  await addFile(page, "march.csv");
  await expect(page.locator(".aq-uploads output")).toHaveText("march.csv: Complete");
  await save.press("Enter");
  await expect(page.getByText("Saving…", { exact: true })).toBeVisible();
  await expect(failure).toBeVisible();
  await expect(failure.locator(".aq-status")).toHaveAttribute("data-tone", "danger");
  await expect(save).toBeFocused();
  await expect(title).toHaveValue("March count");
  await expect(page.locator(".aq-uploads li")).toHaveCount(1);
  await expect(page.getByRole("list", { name: "Attached files" })).toHaveCount(0);
  // The message stays true while the reader goes on editing.
  await title.fill("March count, second");
  await expect(failure).toBeVisible();
  // Without changes there is nothing left to save.
  await page.getByRole("button", { name: "Remove march.csv" }).click();
  await title.clear();
  await expect(failure).toHaveCount(0);
  await title.fill("March count, second");
  await addFile(page, "march.csv");
  await expect(page.locator(".aq-uploads output")).toHaveText("march.csv: Complete");
  await save.press("Enter");
  await expect(page.getByText("Schedule saved", { exact: true })).toBeVisible();
  await expect(failure).toHaveCount(0);
  await expect(title).toHaveValue("March count, second");
  await expect(page.getByRole("list", { name: "Attached files" }).getByRole("listitem")).toHaveCount(1);
});
