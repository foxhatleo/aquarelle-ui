import assert from "node:assert/strict";

import { expect } from "@playwright/test";

const storageKey = "aquarelle-appearance";

/** Collect what React and the browser report. A production build sends hydration errors to the page, not the console. */
export function watchErrors(page) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  return errors;
}

/** Hold the application's scripts back, so that a reader meets the server's markup. Returns a way to let them go. */
export async function holdScripts(page) {
  let release;
  const held = new Promise((resolve) => (release = resolve));
  await page.route("**/*.js*", async (route) => {
    await held;
    await route.continue();
  });
  return release;
}

/** Open a page and wait until React has taken over. */
async function open(page, url) {
  await page.goto(url);
  await page.waitForFunction(() => performance.getEntriesByName("hydrated").length > 0);
}

async function checkDecision(page) {
  const region = page.getByRole("region", { name: "Earlier answers" });
  const choice = region.getByRole("button", { name: "Preview readings" });
  await choice.focus();
  const offset = () => region.evaluate((node) => node.scrollTop);
  const before = await offset();
  assert.ok(before > 0);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Jump to latest" })).toBeVisible();
  await expect(choice).toBeFocused();
  assert.equal(await offset(), before);
}

async function checkRankedCommand(page) {
  const trigger = page.getByRole("button", { name: "Commands", exact: true });
  await trigger.click();
  const search = page.getByRole("dialog").getByRole("combobox");
  await expect(search).toHaveValue("estuary");
  await expect(page.getByRole("option", { name: "Archive" })).toHaveAttribute("aria-selected", "true");
  await search.press("Enter");
  await expect(trigger).toBeFocused();
  assert.equal(await page.evaluate(() => performance.getEntriesByName("archived").length), 1);
}

/** A page whose owner chose light stays light, although the system and an earlier choice are dark. */
async function checkControlledPaint(browser, url) {
  const page = await browser.newPage({ colorScheme: "dark" });
  const errors = watchErrors(page);
  await page.addInitScript((key) => {
    localStorage.setItem(key, "dark");
    // Mantine corrects a wrong scheme before observers run, so the replaced values matter and not the current one.
    window.replacedSchemes = [];
    new MutationObserver((records) => {
      for (const { oldValue } of records) window.replacedSchemes.push(oldValue);
    }).observe(document, {
      subtree: true,
      attributeFilter: ["data-mantine-color-scheme"],
      attributeOldValue: true,
    });
  }, storageKey);
  await open(page, url + "/controlled");
  // The page shows every component of this package, so this also covers a mismatch in their markup. React then draws the
  // whole document again, which would fail the checks below for a less helpful reason.
  assert.deepEqual(errors, []);
  await expect(page.locator("html")).toHaveAttribute("data-mantine-color-scheme", "light");
  const replaced = await page.evaluate(() => window.replacedSchemes);
  // The inline script and Mantine each write the scheme, so an empty list would mean that nothing was recorded.
  assert.ok(replaced.length > 1);
  assert.deepEqual([...new Set(replaced)], ["light"]);
  await checkDecision(page);
  await checkRankedCommand(page);
  assert.deepEqual(errors, []);
  await page.close();
}

/** A question typed before hydration stays in the field and can be sent. */
async function checkEarlyQuestion(browser, url) {
  const page = await browser.newPage();
  const errors = watchErrors(page);
  const release = await holdScripts(page);
  await page.goto(url, { waitUntil: "domcontentloaded" });
  const field = page.getByRole("textbox", { name: "Message", exact: true });
  const send = page.getByRole("button", { name: "Send", exact: true });
  await field.fill("Compare the tides");
  await expect(send).toBeDisabled();
  release();
  await expect(send).toBeEnabled();
  await expect(field).toHaveValue("Compare the tides");
  await send.click();
  await expect(page.getByRole("article").getByText("Compare the tides")).toBeVisible();
  await expect(page.getByText("Reviewed sample")).toBeVisible();
  assert.deepEqual(errors, []);
  await page.close();
}

/** A choice and its reset in one tab reach the other. */
async function checkTwoTabs(browser, url) {
  const context = await browser.newContext({ colorScheme: "light" });
  const tabs = [await context.newPage(), await context.newPage()];
  const errors = tabs.map(watchErrors);
  for (const tab of tabs) await open(tab, url);
  const choose = async (name) => {
    await tabs[0].getByRole("button", { name: "Appearance" }).click();
    await tabs[0].getByRole("menuitem", { name }).click();
  };
  const expectBoth = async (preference, scheme) => {
    for (const tab of tabs) {
      await expect(tab.getByText("Preference: " + preference)).toBeVisible();
      await expect(tab.locator("html")).toHaveAttribute("data-mantine-color-scheme", scheme);
    }
  };
  await choose("Dark");
  await expectBoth("dark", "dark");
  await choose("Reset");
  await expectBoth("system", "light");
  assert.equal(await tabs[1].evaluate((key) => localStorage.getItem(key), storageKey), null);
  // Both follow the system again.
  for (const tab of tabs) await tab.emulateMedia({ colorScheme: "dark" });
  await expectBoth("system", "dark");
  assert.deepEqual(errors.flat(), []);
  await context.close();
}

/** Code with tokens from the server has its colors in the first paint. Other code gets them in the browser. */
async function checkCode(browser, url) {
  const page = await browser.newPage();
  const errors = watchErrors(page);
  const release = await holdScripts(page);
  await page.goto(url + "/controlled", { waitUntil: "domcontentloaded" });
  const keywords = (id) => page.getByTestId(id).locator('[data-syntax="keyword"]');
  await expect(keywords("colored")).toHaveText(["export", "const"]);
  await expect(keywords("plain")).toHaveCount(0);
  // Other components above it may move while they start.
  const size = async () => {
    const { width, height } = await page.getByTestId("plain").boundingBox();
    return { width, height };
  };
  const before = await size();
  release();
  await expect(keywords("plain")).toHaveText(["export", "const"]);
  assert.deepEqual(await size(), before);
  assert.deepEqual(errors, []);
  await page.close();
}

/** Check what happens to a server-rendered page while and after React takes it over. */
export async function checkLifecycle(browser, url) {
  await checkControlledPaint(browser, url);
  await checkEarlyQuestion(browser, url);
  await checkTwoTabs(browser, url);
  await checkCode(browser, url);
  console.log("next hydration, early typing, two tabs and code passed");
}
