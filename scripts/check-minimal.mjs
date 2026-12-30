import assert from "node:assert/strict";

import { chromium, expect } from "@playwright/test";

import { holdScripts, watchErrors } from "./check-lifecycle.mjs";
import { serve } from "./serve.mjs";

/** Reset the form while a tab hides the finished upload: once refused by the form, once allowed. */
async function checkHiddenReset(page) {
  const show = (name) => page.getByRole("tab", { name }).click();
  const reset = page.getByRole("button", { name: "تفريغ" });
  await show("الملاحظات");
  await reset.click();
  await show("الملفات");
  await expect(page.getByText("gauge.txt", { exact: true })).toBeVisible();
  await show("الملاحظات");
  await page.getByRole("button", { name: "إلغاء القفل" }).click();
  await reset.click();
  await show("الملفات");
  await expect(page.getByText("gauge.txt", { exact: true })).toHaveCount(0);
}

/** Hold the app script back while a reader types, then check what the hydrated fields kept and reported. */
async function checkEarlyInput(page, url) {
  const release = await holdScripts(page);
  await page.goto(url, { waitUntil: "commit" });
  const values = [
    ["رسالة", "رسالة مبكرة"],
    ["تصفية", "مرفوض"],
    ["بحث", "شمال"],
  ];
  for (const [label, value] of values) await page.getByLabel(label, { exact: true }).fill(value);
  // The first part of a date takes a whole one.
  const dates = ["من", "إلى"].map((label) => page.getByRole("spinbutton", { name: label }));
  await dates[0].first().fill("2026-01-20");
  await dates[1].first().fill("2026-02-10");
  release();
  const reported = ["رسالة مبكرة", "مرفوض", "شمال", { start: "2026-01-20", end: "2026-02-10" }];
  await expect(page.getByTestId("heard")).toHaveText(JSON.stringify(reported));
  for (const [label, value] of values)
    await expect(page.getByLabel(label, { exact: true })).toHaveValue(value === "مرفوض" ? "ثابت" : value);
  await expect(dates[0].last()).toHaveValue("2026");
  await expect(dates[1].first()).toHaveValue(/^(10|١٠|02|٠٢)$/);
  await page.unroute("**/*.js*");
}

export async function checkMinimal(options) {
  await serve("./node_modules/.bin/vite", ["preview", "--host", "127.0.0.1", "--strictPort"], options, async (url) => {
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage({ colorScheme: "light", viewport: { width: 320, height: 760 } });
      const errors = watchErrors(page);
      const content = await (await fetch(url)).text();
      assert.match(content, /فتح/);
      assert.match(content, /data-mantine-styles/);
      await checkEarlyInput(page, url);
      await page.goto(url);
      const root = page.locator("html");
      const button = page.getByRole("button", { name: "فتح" });
      await expect(button).toHaveCSS("background-color", "rgb(163, 38, 75)");
      await expect(page.locator("body")).toHaveCSS("color", "rgb(32, 30, 40)");
      await expect(button).toHaveCSS("direction", "rtl");
      await expect(button).toHaveCSS("border-radius", "12px");
      // The page raises the small control size. Only the Mantine stylesheet lays out the tab list.
      await expect(button).toHaveCSS("height", "44px");
      await expect(page.getByRole("tablist")).toHaveCSS("display", "flex");
      await button.click();
      const dialog = page.getByRole("dialog", { name: "مراجعة" });
      await expect(dialog).toHaveCSS("direction", "rtl");
      await dialog.getByRole("button", { name: "إغلاق" }).click();
      await page.getByRole("button", { name: "داكن" }).click();
      await expect(root).toHaveAttribute("data-mantine-color-scheme", "dark");
      await page.getByRole("button", { name: "إعادة ضبط" }).click();
      await expect(root).toHaveAttribute("data-mantine-color-scheme", "light");
      await page.emulateMedia({ colorScheme: "dark" });
      await expect(root).toHaveAttribute("data-mantine-color-scheme", "dark");
      assert.equal(await page.evaluate(() => localStorage.getItem("aquarelle-appearance")), null);
      await page
        .getByLabel("إضافة")
        .setInputFiles({ name: "gauge.txt", mimeType: "text/plain", buffer: Buffer.from("16") });
      await page.getByRole("tab", { name: "الملاحظات" }).click();
      await expect(page.getByText("لا توجد ملاحظات")).toBeVisible();
      await page.getByRole("tab", { name: "الملفات" }).click();
      await expect(page.getByText("gauge.txt", { exact: true })).toBeVisible();
      await expect(page.getByText("اكتمل", { exact: true })).toBeVisible();
      await checkHiddenReset(page);
      await page.getByRole("button", { name: "تغيير الاتجاه" }).click();
      await expect(root).toHaveAttribute("dir", "ltr");
      await page.getByRole("button", { name: "إنهاء" }).click();
      await expect(root).toHaveAttribute("dir", "rtl");
      assert.deepEqual(errors, []);
      console.log("React-only install, RTL, theme customization and appearance reset passed");
    } finally {
      await browser.close();
    }
  });
}
