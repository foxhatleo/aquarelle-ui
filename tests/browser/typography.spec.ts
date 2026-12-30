import { expect, test, type Locator, type Page } from "@playwright/test";

import { leftOf, story } from "./story.js";

// Browsers serialize quotes and fallback stacks differently. Compare the primary
// face with the current theme so these checks also work with a custom font stack.
async function expectFace(target: Locator, role: "mono" | "sans" | "serif", before = false) {
  const [actual, expected] = await target.evaluate(
    (node, options) => {
      const style = getComputedStyle(node, options.before ? "::before" : null);
      const primary = (stack: string) => stack.split(",")[0]!.trim().replaceAll('"', "");
      return [primary(style.fontFamily), primary(style.getPropertyValue("--aq-font-" + options.role))];
    },
    { role, before },
  );
  expect(expected).toBeTruthy();
  expect(actual).toBe(expected);
}

test("a record ID keeps its own face and direction within a sentence", async ({ page }) => {
  await story(page, "foundations--typography");
  const sentence = page.getByText(/recorded 16 cm/);
  await expectFace(sentence, "sans");
  await expectFace(sentence.getByText("NW-034"), "mono");
  const arabic = page.locator('p[lang="ar"]');
  await expect(arabic).toHaveCSS("direction", "rtl");
  await expect(arabic.getByText("NW-034")).toHaveCSS("direction", "ltr");
  await expectFace(arabic.getByText("NW-034"), "mono");
});

test("narrow reports align navigation and readings while retaining literal filenames", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await story(page, "workflows-research-workspace--overview");
  const entries = page.getByRole("navigation", { name: "On this page" }).getByRole("listitem");
  await expectFace(entries.first(), "sans", true);
  const offsets = await entries.evaluateAll((items) => items.map((node) => node.getBoundingClientRect().left));
  expect(offsets).toHaveLength(3);
  expect(new Set(offsets).size).toBe(1);
  for (const value of ["38 cm", "04:00"]) {
    const label = page.getByRole("figure").getByText(value, { exact: true });
    await expectFace(label, "sans");
    await expect(label).toHaveCSS("font-variant-numeric", "tabular-nums");
  }
  await page.getByRole("button", { name: "Original station record" }).press("Enter");
  await expectFace(page.getByText("jetty.csv", { exact: true }), "mono");
  await expectFace(page.getByRole("button", { name: "Copy CSV" }), "sans");
});

test("guide navigation, identifiers and examples keep distinct text roles", async ({ page }) => {
  await page.goto("/iframe.html?viewMode=docs&externalAudit=1&id=components-actions-button--docs");
  await expectFace(page.locator(".aq-guide > header").getByText("Actions", { exact: true }), "sans");
  await expectFace(page.getByRole("heading", { name: "Button", exact: true }), "serif");
  await expectFace(page.getByRole("tab", { name: "Basic" }), "sans");
  await expectFace(page.getByRole("tabpanel").locator("pre code"), "mono");
  const count = page.locator(".reference summary span").first();
  await expectFace(count, "sans");
  await expect(count).toHaveCSS("font-variant-numeric", "tabular-nums");
  await page.getByRole("searchbox", { name: "Filter Button props" }).fill("justify");
  await expectFace(page.getByRole("rowheader", { name: "justify" }).locator("code"), "mono");
});

test("RTL color values resolve separately from the eyedropper and placeholder", async ({ page }) => {
  await page.setViewportSize({ width: 340, height: 480 });
  await page.goto(
    "/iframe.html?viewMode=story&externalAudit=1&id=components-inputs-colorinput--playground&globals=appearance:dark;direction:rtl",
  );
  const field = page.getByRole("textbox", { name: "Map marker" });
  const placeholder = await field.evaluate((node) => getComputedStyle(node, "::placeholder").fontFamily);
  await expect(page.locator(".aq-field-label")).toHaveCSS("font-family", placeholder);
  await field.fill("#abc391");
  await field.press("Escape");
  await field.blur();
  await expect(field).toHaveValue("#abc391");
  await expectFace(field, "mono");
  await expect(field).toHaveCSS("direction", "rtl");
  await expect(field).toHaveCSS("unicode-bidi", "plaintext");
});

test("an application page and a guide page set their titles alike", async ({ page }) => {
  const look = async () => {
    const { fontSize, letterSpacing } = await page.getByRole("heading", { level: 1 }).evaluate((node) => {
      const style = getComputedStyle(node);
      return { fontSize: style.fontSize, letterSpacing: style.letterSpacing };
    });
    return { fontSize, spacing: parseFloat(letterSpacing) / parseFloat(fontSize) };
  };
  await page.setViewportSize({ width: 1280, height: 900 });
  await story(page, "examples--review-queue");
  const application = await look();
  expect(application.spacing).toBeCloseTo(-0.025, 3);
  await story(page, "workflows-station-records--overview");
  expect(await look()).toEqual(application);
  await page.goto("/iframe.html?viewMode=docs&externalAudit=1&id=components-actions-button--docs");
  expect(await look()).toEqual(application);
});

/** The fitted fallback needs Georgia. Systems without it go on to the next name in the stack. */
const hasGeorgia = (page: Page) =>
  page.evaluate(() => {
    const context = document.createElement("canvas").getContext("2d")!;
    const width = (family: string) => {
      context.font = "40px " + family;
      return context.measureText("Station records").width;
    };
    return width("Georgia, monospace") !== width("monospace");
  });

for (const width of [375, 1280])
  test(`an article keeps its lines when Newsreader arrives late at ${width}px`, async ({ page, browserName }) => {
    test.skip(browserName === "firefox", "Firefox starts no second face while the first one loads.");
    await page.setViewportSize({ width, height: 900 });
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route("**/*.woff2", async (route) => {
      await held;
      await route.continue();
    });
    const id = "examples--article";
    await page.goto("/iframe.html?viewMode=story&externalAudit=1&id=" + id + "&globals=appearance:light;accent:aqua");
    await expect(page.locator("#storybook-root")).toHaveAttribute("data-completed", id, { timeout: 15000 });
    test.skip(!(await hasGeorgia(page)), "This system has no Georgia to fit.");
    const layout = () =>
      page.locator(".aq-prose").evaluate((article) => ({
        lines: Array.from(article.querySelectorAll("h1, h2, blockquote"), (node) =>
          Math.round(node.getBoundingClientRect().height),
        ),
        height: Math.round(article.getBoundingClientRect().height),
      }));
    const loaded = () => page.evaluate(() => document.fonts.check('600 30px "Newsreader Variable"'));
    expect(await loaded()).toBe(false);
    const before = await layout();
    release();
    await expect.poll(loaded).toBe(true);
    await page.evaluate(() => document.fonts.ready);
    const after = await layout();
    expect(after.lines).toEqual(before.lines);
    // The system's sans and Geist can differ by a pixel.
    expect(Math.abs(after.height - before.height)).toBeLessThanOrEqual(2);
  });

test("the fitted fallback stays out of scripts that Newsreader does not cover", async ({ page }) => {
  await story(page, "examples--article");
  test.skip(!(await hasGeorgia(page)), "This system has no Georgia to fit.");
  const widths = await page.evaluate(async () => {
    await document.fonts.load('600 40px "Newsreader Fallback"');
    const stack = getComputedStyle(document.documentElement).getPropertyValue("--aq-font-serif");
    const measure = (text: string, family: string) => {
      const node = document.body.appendChild(document.createElement("span"));
      node.style.cssText = `position:absolute;white-space:nowrap;font-size:40px;font-weight:600;font-family:${family}`;
      node.textContent = text;
      const { width } = node.getBoundingClientRect();
      node.remove();
      return width;
    };
    const family = '"Newsreader Fallback", monospace';
    return {
      cyrillic: [measure("Станция", stack), measure("Станция", "Georgia, serif")],
      latin: measure("Station records", family) / measure("Station records", "Georgia"),
    };
  });
  expect(widths.cyrillic[0]).toBeCloseTo(widths.cyrillic[1]!, 0);
  expect(widths.latin).toBeCloseTo(0.844, 2);
});

test("the article keeps units after their numbers on a right-to-left page", async ({ page }) => {
  await page.goto("/iframe.html?viewMode=story&externalAudit=1&id=examples--article&globals=direction:rtl");
  for (const [number, unit] of [
    ["14.2", "°C"],
    ["42", "cm"],
  ] as const) {
    const cell = page.getByRole("cell", { name: `${number} ${unit}`, exact: true });
    expect.soft(await leftOf(cell, number), unit).toBeLessThan(await leftOf(cell, unit));
  }
});
