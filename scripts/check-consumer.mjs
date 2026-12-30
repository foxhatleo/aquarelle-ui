import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { join } from "node:path";

import { AxeBuilder } from "@axe-core/playwright";
import { chromium, expect } from "@playwright/test";

import { checkLifecycle, watchErrors } from "./check-lifecycle.mjs";
import { checkPalettes } from "./check-palettes.mjs";
import { serve } from "./serve.mjs";

export async function checkConsumer(framework, options) {
  const consumer = createRequire(join(options.cwd, "package.json"));
  const library = createRequire(consumer.resolve("@aquarelle-ui/react/styles.css"));
  const core = createRequire(library.resolve("@mantine/core"));
  const hooks = createRequire(library.resolve("@mantine/hooks"));
  for (const resolveFrom of [library, core, hooks]) {
    assert.equal(resolveFrom.resolve("react"), consumer.resolve("react"));
    assert.equal(resolveFrom.resolve("react-dom"), consumer.resolve("react-dom"));
  }
  assert.equal(core.resolve("@mantine/hooks"), library.resolve("@mantine/hooks"));
  const next = framework === "next";
  // A second copy of Mantine would not find our provider.
  if (next) assert.equal(consumer.resolve("@mantine/core"), library.resolve("@mantine/core"));
  const args = next ? ["start", "--hostname", "127.0.0.1"] : ["preview", "--host", "127.0.0.1", "--strictPort"];
  await serve(`./node_modules/.bin/${framework}`, args, options, async (url) => {
    const browser = await chromium.launch();
    try {
      if (next) await checkLifecycle(browser, url);
      else {
        await checkPalettes(browser, url, consumer);
        await checkFirstPaint(browser, url);
        await checkOnDemand(browser, url);
      }
      for (const scheme of ["light", "dark"]) {
        await checkScheme(browser, url, scheme, next);
        console.log(framework, scheme, "passed");
      }
    } finally {
      await browser.close();
    }
  });
}

async function audit(page) {
  // A menu that is still fading in has less contrast.
  await page.waitForFunction(() => document.getAnimations().every((one) => one.animationName !== "aq-fade"));
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  assert.deepEqual(
    result.violations.map(({ id, nodes }) => [id, nodes.map((n) => n.failureSummary)]),
    [],
  );
}

/** Only a page that shows a known language loads the highlighter, and from nowhere but its own server. */
async function checkOnDemand(browser, url) {
  const policy = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'";
  for (const [query, expected] of [
    ["", 0],
    ["?code=CSV", 0],
    ["?code=TS", 1],
  ]) {
    const page = await browser.newPage();
    const errors = watchErrors(page);
    const requests = [];
    page.on("request", (request) => requests.push(new URL(request.url())));
    // Turning patterns of a grammar into code must not need `eval`.
    await page.route(url + "/" + query, async (route) => {
      const response = await route.fetch();
      await route.fulfill({ response, headers: { ...response.headers(), "content-security-policy": policy } });
    });
    await page.goto(url + "/" + query, { waitUntil: "networkidle" });
    await expect(page.locator('[data-syntax="keyword"]')).toHaveText(expected ? ["const"] : []);
    const loaded = (name) => requests.filter(({ pathname }) => pathname.includes("/" + name + "-")).length;
    assert.equal(loaded("grammar"), expected, query);
    assert.equal(loaded("typescript"), expected, query);
    assert.equal(loaded("tsx"), 0, query);
    assert.ok(requests.every(({ origin, protocol }) => origin === url || protocol === "data:"));
    assert.deepEqual(errors, []);
    await page.close();
  }
}

/** Withhold the application, so that only the inline script and the stylesheet decide the first paint. */
async function checkFirstPaint(browser, url) {
  for (const [system, saved, scheme, color] of [
    ["dark", null, "dark", "rgb(18, 20, 28)"],
    ["light", "dark", "dark", "rgb(18, 20, 28)"],
    ["dark", "light", "light", "rgb(249, 248, 246)"],
  ]) {
    const page = await browser.newPage({ colorScheme: system });
    if (saved) await page.addInitScript((value) => localStorage.setItem("aquarelle-appearance", value), saved);
    await page.route("**/*.js*", (route) => route.fulfill({ contentType: "application/javascript", body: "" }));
    await page.goto(url);
    await expect(page.locator("html")).toHaveAttribute("data-mantine-color-scheme", scheme);
    await expect(page.locator("html")).toHaveCSS("color-scheme", scheme);
    await expect(page.locator("body")).toHaveCSS("background-color", color);
    assert.equal(await page.locator("#root > *").count(), 0);
    await page.close();
  }
}

async function navigate(page, url, next) {
  let previousPolicy;
  if (next) {
    const response = await fetch(url);
    previousPolicy = response.headers.get("content-security-policy");
    assert.match(previousPolicy, /script-src 'self' 'nonce-/);
    const html = await response.text();
    assert.match(html, /<h1>The tide notebook<\/h1>/);
    assert.match(html, /data-mantine-script/);
    assert.match(html, /Harbour lights/);
    assert.match(html, /Salt marsh/);
  }
  const navigation = await page.goto(url);
  if (next) {
    const policy = await navigation.headerValue("content-security-policy");
    assert.notEqual(policy, previousPolicy);
    assert.match(policy, /style-src 'self' 'nonce-[^']+';/);
    const nonce = policy.match(/'nonce-([^']+)'/)[1];
    assert.equal(await page.locator("script[data-mantine-script]").evaluate((element) => element.nonce), nonce);
    assert.ok(
      await page
        .locator("style[data-mantine-styles]")
        .evaluateAll((nodes, expected) => nodes.length > 0 && nodes.every((n) => n.nonce === expected), nonce),
    );
  }
}

async function checkFonts(page, url, fontRequests, next) {
  const loaded = await page.evaluate(async () => {
    await document.fonts.ready;
    return Array.from(document.fonts)
      .filter((face) => face.status === "loaded")
      .map((face) => face.family);
  });
  // The fitted Georgia downloads nothing. It shows only on a system that has it, while Newsreader is on its way.
  const downloaded = new Set(loaded.filter((family) => family !== "Newsreader Fallback"));
  assert.deepEqual(
    [...downloaded].toSorted(),
    next ? [] : ["Geist Mono Variable", "Geist Variable", "Newsreader Variable"],
  );
  for (const file of fontRequests) assert.equal(new URL(file).origin, url);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}

async function checkKeyboard(page, input, button) {
  await audit(page);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to observations" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#observations")).toBeFocused();
  const region = page.getByRole("region", { name: "Sampling data" });
  await page.keyboard.press("Tab");
  await expect(region).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => region.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  await page.setViewportSize({ width: 900, height: 720 });
  await expect(region).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(region).toHaveCount(0);
  await page.setViewportSize({ width: 320, height: 720 });
  await expect(region).toHaveCount(1);
  await expect(page.locator(".aq-choice").first()).toHaveCSS("transition-duration", "0s");
  await expect(page.locator(".aq-switch-track")).toHaveCSS("transition-duration", "0s");
  const translated = page.locator('button[lang="de"] .aq-button-label');
  assert.ok(
    await translated.evaluate((el) => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight + 1),
  );
  const password = page.getByLabel("Review password");
  await password.focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Toggle password visibility" })).toBeFocused();
  await page.keyboard.press("Space");
  await expect(password).toHaveAttribute("type", "text");
  await page.getByRole("tab", { name: "Changes" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Versions" })).toHaveAttribute("aria-selected", "true");
  await input.focus();
  await page.keyboard.press("Tab");
  await expect(button).toBeFocused();
  await expect(button).toHaveCSS("outline-style", "solid");
}

async function checkPreferences(page, root, button, scheme, next) {
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Review collection" });
  await expect(dialog).toBeVisible();
  if (next) {
    const nonce = await page.locator("script[data-mantine-script]").evaluate((el) => el.nonce);
    assert.ok(
      await page
        .locator("style")
        .evaluateAll((styles, expected) => styles.every((style) => style.nonce === expected), nonce),
      "Every style tag needs the document nonce",
    );
  }
  await expect(dialog).toHaveCSS("background-color", scheme === "dark" ? "rgb(34, 37, 50)" : "rgb(254, 253, 252)");
  await expect(dialog.getByRole("button", { name: "Close" })).toBeFocused();
  await audit(page);
  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "Dark" })).toBeFocused();
  await audit(page);
  if (scheme === "dark") await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  const opposite = scheme === "light" ? "dark" : "light";
  await expect(root).toHaveAttribute("data-mantine-color-scheme", opposite);
  if (next) {
    // Withhold hydration while the inline bootstrap applies the saved preference.
    let withheld = 0;
    await page.route("**/*.js*", (route) => {
      withheld++;
      return route.fulfill({ contentType: "application/javascript", body: "" });
    });
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(root).toHaveAttribute("data-mantine-color-scheme", opposite);
    assert.ok(withheld > 0);
    await page.unroute("**/*.js*");
  }
  await page.reload();
  await expect(page.getByText("Preference: " + opposite)).toBeVisible();
  await expect(root).toHaveAttribute("data-mantine-color-scheme", opposite);
}

/** The server's rows are shown without another request, and the next page asks once. */
async function checkServedTable(page) {
  const requests = () => page.evaluate(() => performance.getEntriesByName("records-request").length);
  await expect(page.getByRole("rowheader", { name: "Harbour lights" })).toBeVisible();
  assert.equal(await requests(), 0);
  await page.getByRole("button", { name: "Next", exact: true }).press("Enter");
  await expect(page.getByRole("rowheader", { name: "Harbour swell" })).toBeVisible();
  assert.equal(await requests(), 1);
}

/** The choices from the server need no request either, and a search asks once. */
async function checkServedChoices(page) {
  const requests = () => page.evaluate(() => performance.getEntriesByName("stations-request").length);
  await expect(page.getByRole("radio", { name: "Harbour light" })).toBeVisible();
  assert.equal(await requests(), 0);
  await page.getByRole("searchbox", { name: "Find a station" }).fill("marsh");
  await expect(page.getByRole("radio", { name: "Harbour light" })).toHaveCount(0);
  await expect(page.getByRole("radio", { name: "Salt marsh" })).toBeVisible();
  assert.equal(await requests(), 1);
}

async function checkFileButton(page) {
  const button = page.getByRole("button", { name: "Import file" });
  await button.focus();
  for (const count of [1, 2]) {
    const [picker] = await Promise.all([page.waitForEvent("filechooser"), page.keyboard.press("Space")]);
    await picker.setFiles(join(import.meta.dirname, "../fixtures/shared/screen.tsx"));
    await expect(button).toBeFocused();
    assert.equal(await page.evaluate(() => performance.getEntriesByName("screen.tsx").length), count);
  }
}

async function checkScheme(browser, url, scheme, next) {
  const context = await browser.newContext({
    colorScheme: scheme,
    reducedMotion: "reduce",
    viewport: { width: 320, height: 720 },
  });
  const page = await context.newPage();
  const errors = watchErrors(page);
  const fontRequests = [];
  page.on("request", (request) => {
    if (request.resourceType() === "font") fontRequests.push(request.url());
  });
  await navigate(page, url, next);
  await expect(page.getByRole("heading", { name: "The tide notebook" })).toBeVisible();
  await checkFonts(page, url, fontRequests, next);
  const root = page.locator("html");
  await expect(root).toHaveAttribute("data-mantine-color-scheme", scheme);
  // The browser's own yellow would mean that the separate Mantine stylesheet is missing.
  if (next) await expect(page.locator("mark")).not.toHaveCSS("background-color", "rgb(255, 255, 0)");
  const button = page.getByRole("button", { name: "Review changes" });
  await expect(page.locator("article.aq-prose")).toHaveCSS("max-width", "608px");
  // Bundlers must keep the scope of the article styles. The two consumers load the stylesheets in different orders.
  await expect(page.locator(".aq-prose .aq-figure")).toHaveCSS("margin", "16px 0px");
  await expect(page.locator(".aq-empty h3")).toHaveCSS("margin", "0px");
  await expect(page.locator('p[lang="ja"]')).toHaveCSS("line-height", "32.3px");
  await expect(page.locator('p[lang="ar"]')).toHaveCSS("direction", "rtl");
  await expect(page.locator('span[lang="en"]')).toHaveCSS("unicode-bidi", "isolate");
  await expect(button).toHaveCSS("color", scheme === "dark" ? "rgb(0, 0, 0)" : "rgb(255, 255, 255)");
  const input = page.getByRole("textbox", { name: "Collection title" });
  await expect(input).toHaveAccessibleDescription("Enter a title before saving.");
  await checkKeyboard(page, input, button);
  await checkPreferences(page, root, button, scheme, next);
  await page.getByRole("button", { name: /Ready/ }).click();
  await expect(page.getByText("Record checked")).toBeVisible();
  const archive = page.getByRole("button", { name: "Open archive" });
  await archive.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Archive entry" })).toBeVisible();
  await checkFileButton(page);
  await page.keyboard.press("Escape");
  await expect(archive).toBeFocused();
  await page.evaluate(() => performance.clearMarks("completed-turn"));
  await page.getByRole("textbox", { name: "Message", exact: true }).fill("Review");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.getByText("Reviewed sample")).toBeVisible();
  assert.equal(await page.evaluate(() => performance.getEntriesByName("completed-turn").length), 0);
  if (next) {
    await checkServedTable(page);
    await checkServedChoices(page);
  }
  await audit(page);
  assert.deepEqual(errors, []);
  await context.close();
}
