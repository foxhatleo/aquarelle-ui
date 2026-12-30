import { expect, test, type Locator, type Page } from "@playwright/test";

import { story } from "./story.js";

const bottom = async (item: Locator) => (await item.boundingBox())!.y + (await item.boundingBox())!.height;
const top = async (item: Locator) => (await item.boundingBox())!.y;

test("a tooltip repeats the name of a button that does something", async ({ page, context, browserName }) => {
  if (browserName === "chromium") await context.grantPermissions(["clipboard-write"]);
  await story(page, "patterns--overlays");
  await expect(page.getByRole("button", { name: /Elevation/ })).toHaveCount(0);
  await expect(page.locator(".plate").getByText("It stands 3 m above mean sea level.")).toBeVisible();
  const copy = page.getByRole("button", { name: "Copy station ID" });
  await copy.focus();
  await expect(page.getByRole("tooltip")).toHaveText("Copy station ID");
  if (browserName === "chromium") {
    await page.keyboard.press("Enter");
    await expect(page.getByRole("tooltip")).toHaveText("Copied");
    await expect(page.locator(".plate").getByText("Station ID copied")).toBeAttached();
    await expect(copy).toBeFocused();
  }
});

test("a tap on the copy button shows that it worked", async ({ browser, baseURL, browserName }) => {
  test.skip(browserName === "firefox", "Firefox cannot emulate a phone");
  const context = await browser.newContext({
    baseURL: baseURL!,
    viewport: { width: 375, height: 800 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
    ...(browserName === "chromium" ? { permissions: ["clipboard-write"] } : {}),
  });
  const page = await context.newPage();
  await story(page, "patterns--overlays");
  await page.getByRole("button", { name: "Copy station ID" }).tap();
  await expect(page.getByRole("tooltip")).toHaveText("Copied");
  await context.close();
});

test("every button of the Tooltip page changes something", async ({ page }) => {
  await story(page, "components-overlays-tooltip--playground");
  const count = page.getByText(/stations in this survey/);
  await expect(count).toHaveText("14 stations in this survey");
  await page.getByRole("button", { name: "Add station" }).click();
  await expect(count).toHaveText("15 stations in this survey");
  await story(page, "components-overlays-tooltip--tooltip-group");
  await page.getByRole("button", { name: "Zoom out" }).click();
  await expect(page.getByText("Zoom 90%")).toBeVisible();
  await story(page, "components-overlays-tooltip--tooltip-floating");
  await expect(page.getByRole("button")).toHaveCount(0);
});

test("the form explains the required mark and keeps a short identifier in one piece", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await story(page, "patterns--fields");
  const legend = page.locator(".plate").getByText("Fields marked * are required.");
  await expect(legend).toBeVisible();
  const first = page.getByLabel("Station name");
  await expect(first).toHaveAttribute("required", "");
  expect(await bottom(legend)).toBeLessThan(await top(first));
  // Every width up to that of the whole sentence, so that a line would end at each hyphen once.
  const broken = await page
    .locator(".plate")
    .getByText("followed by digits")
    .evaluate((message) => {
      const pieces = [...message.querySelectorAll(".aq-identifier")];
      const widths = Array.from({ length: 100 }, (_, i) => 80 + 3 * i);
      const field = message.parentElement!;
      const found = widths.filter((width) => {
        field.style.width = width + "px";
        return pieces.some((piece) => piece.getClientRects().length !== 1);
      });
      field.style.removeProperty("width");
      return found;
    });
  expect(broken).toEqual([]);
  await page.addStyleTag({ content: "html { font-size: 125% }" });
  await page.setViewportSize({ width: 320, height: 800 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("every form with several fields explains the required mark above them", async ({ page }) => {
  for (const [id, text] of [
    ["workflows-survey-settings--overview", /Fields marked \* are required\./],
    ["workflows-localized-records--german", /Mit \* markierte Felder/],
    ["workflows-localized-records--arabic", /بعلامة \* مطلوبة/],
    ["workflows-localized-records--japanese", /^\* の付いた項目/],
    ["examples--settings", /Fields marked \* are required\./],
    ["examples--sign-in", /Fields marked \* are required\./],
  ] as const) {
    await story(page, id);
    const legend = page.locator("form").getByText(text);
    await expect(legend, id).toBeVisible();
    expect(await bottom(legend), id).toBeLessThan(await top(page.locator("form [required]").first()));
  }
});

test("a heading stands closer to its own block than to the one above", async ({ page }) => {
  await story(page, "workflows-code-and-changes--overview");
  const headings = page.locator(".plate").getByRole("heading");
  await expect(headings).toHaveText(["Import", "Correction", "Import history"]);
  const gaps = await headings.evaluateAll((all) =>
    all.slice(1).map((heading) => {
      const box = heading.getBoundingClientRect();
      const above = [...document.querySelectorAll(".plate .aq-snippet")]
        .map((block) => block.getBoundingClientRect().bottom)
        .filter((edge) => edge > 0 && edge <= box.top);
      return [box.top - Math.max(...above), heading.nextElementSibling!.getBoundingClientRect().top - box.bottom];
    }),
  );
  expect(gaps).toHaveLength(2);
  for (const [above, below] of gaps) expect(above).toBeGreaterThanOrEqual(2 * below!);

  await story(page, "foundations--motion");
  const next = page.getByRole("heading", { name: "In your own components" });
  expect((await top(next)) - (await bottom(page.locator(".plate").last()))).toBeGreaterThanOrEqual(32);

  await story(page, "patterns--focus");
  const trigger = page.getByRole("button", { name: "Station notes" });
  const { width } = (await trigger.boundingBox())!;
  await trigger.click();
  const panel = page.locator(".plate .mantine-Paper-root");
  expect((await top(panel)) - (await bottom(trigger))).toBe(12);
  expect((await trigger.boundingBox())!.width).toBe(width);
  await expect(panel.getByRole("button", { name: "Close notes" })).toBeVisible();
  // The words start at the padding of the panel, without a margin of their own.
  const padding = await panel.evaluate((node) => parseFloat(getComputedStyle(node).paddingBlockStart));
  expect((await top(panel.getByText("Sampled at low tide."))) - (await top(panel))).toBe(padding);
});

/** The color in the middle of a wash, as the browser paints it. */
async function sample(page: Page, picture: Locator, points: readonly (readonly [number, number])[]) {
  const shot = (await picture.screenshot()).toString("base64");
  const size = await picture.evaluate((svg: SVGSVGElement) => [svg.viewBox.baseVal.width, svg.viewBox.baseVal.height]);
  return page.evaluate(
    async ([data, [width, height], places]) => {
      const image = new Image();
      image.src = "data:image/png;base64," + data;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const paint = canvas.getContext("2d")!;
      paint.drawImage(image, 0, 0);
      return places.map(([x, y]) => [
        ...paint.getImageData((x / width!) * image.width, (y / height!) * image.height, 1, 1).data,
      ]);
    },
    [shot, size, points] as const,
  );
}
for (const [id, selector, points] of [
  // Water, the far hill and the sand.
  [
    "examples--article",
    "article svg",
    [
      [300, 205],
      [85, 110],
      [100, 178],
    ],
  ],
  // Water, the far hill and the near hill.
  [
    "start-here--introduction",
    ".hero > svg",
    [
      [230, 235],
      [120, 175],
      [300, 190],
    ],
  ],
] as const)
  test(`the paper edge leaves the colors of the washes alone in ${id}`, async ({ page }) => {
    await story(page, id);
    const picture = page.locator(selector).first();
    const rough = await sample(page, picture, points);
    const filtered = await picture.evaluate((svg) => {
      const shapes = svg.querySelectorAll("[filter]");
      for (const shape of shapes) shape.removeAttribute("filter");
      return shapes.length;
    });
    expect(filtered).toBeGreaterThan(0);
    const plain = await sample(page, picture, points);
    const shift = rough.map((color, i) => Math.max(...color.map((value, j) => Math.abs(value - plain[i]![j]!))));
    expect(Math.max(...shift), "largest change of a channel, by point: " + shift.join(", ")).toBeLessThanOrEqual(8);
  });

test("the reading bar takes no space and covers nothing on paper", async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 500 });
  await story(page, "components-typography-and-reading-readingprogress--scroll-tracking");
  const progress = page.getByRole("progressbar", { name: "Survey progress" });
  await page.evaluate(() => window.scrollTo(0, 500));
  await expect(progress).toBeInViewport({ ratio: 1 });
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".aq-reading")).toBeHidden();
  const stuck = await page
    .locator("article, article *")
    .evaluateAll((all) =>
      all
        .filter((node) => getComputedStyle(node).position === "sticky")
        .map((node) => node.getBoundingClientRect().height),
    );
  expect(stuck.filter((height) => height > 0)).toEqual([]);
});
