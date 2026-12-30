import { expect, test } from "@playwright/test";

interface Screen {
  id: string;
  appearance: "light" | "dark";
  accent: string;
  width: number;
  direction?: "rtl";
  /** Also compare this screen in Firefox and WebKit. */
  engines?: boolean;
}
const both = (width: number, narrow: number, ids: string[], engines = false): Screen[] =>
  ids.flatMap((id) => [
    { id, appearance: "light", accent: "aqua", width, engines },
    { id, appearance: "dark", accent: "rose", width: narrow, engines },
  ]);
const components = (names: string[], engines?: boolean) =>
  both(
    640,
    640,
    names.map((name) => `components-${name}`),
    engines,
  );

const screens: Screen[] = [
  { id: "start-here--introduction", appearance: "light", accent: "aqua", width: 1000 },
  { id: "examples--review-queue", appearance: "dark", accent: "rose", width: 980 },
  { id: "patterns--fields", appearance: "light", accent: "jade", width: 860 },
  { id: "examples--article", appearance: "light", accent: "aqua", width: 380 },
  { id: "examples--settings", appearance: "dark", accent: "iris", width: 375, direction: "rtl" },
  ...both(1000, 375, [
    "patterns--actions",
    "patterns--choices",
    "patterns--feedback",
    "patterns--utilities",
    "workflows-station-records--overview",
    "workflows-ai-conversation--overview",
    "workflows-code-and-changes--overview",
    "workflows-field-inbox--overview",
  ]),
  ...components([
    "data-display-accordion--playground",
    "data-display-datatable--playground",
    "data-display-table--playground",
    "feedback-alert--playground",
    "inputs-segmentedcontrol--playground",
    "inputs-select--playground",
    "inputs-switch--playground",
    "navigation-navlink--playground",
    "navigation-pagination--playground",
    "navigation-tabs--playground",
  ]),
  // Browsers lay out a fieldset and draw native controls, tracks and progress in their own way, so these are compared in
  // Firefox and WebKit too.
  ...both(1000, 375, ["workflows-survey-settings--overview"], true),
  ...components(
    [
      "feedback-progress--playground",
      "inputs-daterange--playground",
      "inputs-fieldset--filled",
      "inputs-nativeselect--playground",
      "inputs-slider--playground",
      "typography-and-reading-readingprogress--playground",
    ],
    true,
  ),
];

for (const { id, appearance, accent, width, direction = "ltr", engines } of screens) {
  test(`${id} in ${appearance}`, { tag: engines ? "@engines" : [] }, async ({ page }) => {
    // Components sit in a short frame so a difference is easy to find in the image.
    await page.setViewportSize({ width, height: id.startsWith("components-") ? 280 : 810 });
    const globals = `appearance:${appearance};accent:${accent};direction:${direction}`;
    await page.goto(`/iframe.html?viewMode=story&externalAudit=1&id=${id}&globals=${globals}`);
    await expect(page.locator("#storybook-root")).toHaveAttribute("data-completed", id, { timeout: 15000 });
    // The colors of code arrive with their grammar.
    if (id.startsWith("workflows-code-")) await expect(page.locator('[data-syntax="keyword"]').first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await expect(page).toHaveScreenshot(`${id}-${appearance}.png`, { fullPage: true });
  });
}
