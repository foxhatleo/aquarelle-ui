import { expect, test, type Locator } from "@playwright/test";

import { leftOf, story } from "./story.js";

const id = "workflows-localized-records--";
// Words of the English labels that these components bring along.
const english =
  /\b(filter|results?|select|page|previous|next|clear|from|through|save|reset|add|files?|remove|complete|assistant|copy|navigation|skip|reply|close)\b/i;

for (const [name, lang, dir, sections, northJetty] of [
  ["german", "de", "ltr", "Bereiche", "Nordmole"],
  ["arabic", "ar", "rtl", "الأقسام", "الرصيف الشمالي"],
  ["japanese", "ja", "ltr", "セクション", "北防波堤"],
] as const) {
  test(`the ${name} screen is translated as a whole and fits a narrow page`, async ({ page }) => {
    for (const width of [1000, 320]) {
      await page.setViewportSize({ width, height: 800 });
      await story(page, id + name);
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await expect(page.locator("html")).toHaveAttribute("dir", dir);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), String(width)).toBe(width);
      // The same number as in Choosing an action.
      await expect(page.getByRole("row").filter({ hasText: northJetty })).toContainText("NW-034");
      await page.getByRole("table").getByRole("checkbox").nth(1).check();
      const parts = [await page.locator(".aq-shell").ariaSnapshot()];
      if (width === 320) {
        await page.getByRole("button", { name: sections, exact: true }).click();
        parts.push(await page.getByRole("dialog", { name: sections }).ariaSnapshot());
      }
      // Leave out the roles that start each line, such as navigation, and the addresses of links.
      const names = parts.join("\n").replace(/^ *- '?(\/url.*|\w+)/gm, "");
      expect(names.match(english)).toBeNull();
    }
  });
}

test("a reset returns the whole form to the record", async ({ page }) => {
  await story(page, id + "german");
  const name = page.getByRole("textbox", { name: "Bezeichnung der Messreihe" });
  const start = page.getByRole("spinbutton", { name: /^Von / });
  const file = page.getByRole("button", { name: /^NW-034 .*csv: Entfernen$/ });
  const reset = page.getByRole("button", { name: "Zurücksetzen", exact: true });
  const saved = page.getByText("Messung gespeichert", { exact: true });
  await name.fill("NW-034 Januar");
  await start.first().fill("2027-01-02");
  await file.click();
  await expect(file).toHaveCount(0);
  await page.getByRole("button", { name: "Änderungen speichern" }).click();
  await expect(saved).toBeVisible();
  await reset.press("Enter");
  await expect.soft(name).toHaveValue("");
  const shown = (parts: Locator) =>
    parts.evaluateAll((fields) => fields.map((field) => (field as HTMLInputElement).value));
  await expect.poll(() => shown(start)).toEqual(["14", "01", "2027"]);
  await expect.poll(() => shown(page.getByRole("spinbutton", { name: /^Bis / }))).toEqual(["19", "01", "2027"]);
  await expect.soft(file).toBeVisible();
  await expect.soft(saved).toHaveCount(0);
  await expect(reset).toBeFocused();
});

test("the toolbar's direction leaves the Arabic screen alone", async ({ page }) => {
  await page.goto("/iframe.html?viewMode=story&externalAudit=1&id=" + id + "arabic&globals=direction:ltr");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.goto("/iframe.html?viewMode=story&externalAudit=1&id=" + id + "german&globals=direction:rtl");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
});

test("an Arabic page keeps the sign of a reading in front of its digits", async ({ page }) => {
  await story(page, id + "arabic");
  await page.getByRole("table").getByRole("button").nth(1).click();
  const reading = page.getByRole("cell", { name: "12.5" });
  expect(await leftOf(reading, "-")).toBeLessThan(await leftOf(reading, "12.5"));
});

test("the toolbar says that its direction is for the English pages", async ({ page }) => {
  await page.goto("/?path=/story/patterns--fields");
  await page.getByRole("button", { name: /direction/i }).click();
  await page.getByText("Right to left, English words").click();
  await expect(page.frameLocator("#storybook-preview-iframe").locator("html")).toHaveAttribute("dir", "rtl");
});
