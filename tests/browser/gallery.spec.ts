import { AxeBuilder } from "@axe-core/playwright";
import { test, expect, type Page } from "@playwright/test";

async function openStory(page: Page, id: string, globals = "appearance:light;accent:aqua") {
  await page.goto("/iframe.html?viewMode=story&externalAudit=1&id=" + id + "&globals=" + globals);
  await expect(page.locator("#storybook-root")).toHaveAttribute("data-completed", id);
  await page.evaluate(() => document.fonts.ready);
}

test("navigate from the introduction into a live example", async ({ page }) => {
  await page.goto("/?path=/story/start-here--introduction");
  const frame = page.frameLocator("#storybook-preview-iframe");
  await frame.getByRole("link", { name: "Get started" }).click();
  await expect(frame.getByRole("textbox", { name: "Collection title" })).toBeVisible();
});

test("filter the queue, recover from no results and restore focus after a dialog", async ({ page }) => {
  await openStory(page, "examples--review-queue");
  await page.getByRole("searchbox").fill("unlisted");
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.getByRole("searchbox")).toBeFocused();
  const trigger = page.getByRole("button", { name: "Review Wintering birds" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Wintering birds" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Close" })).toBeFocused();
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press("Tab");
    await expect.poll(() => dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
});
test("RTL reverses horizontal tab navigation", async ({ page }) => {
  await openStory(page, "components-navigation-tabs--playground", "appearance:dark;accent:rose;direction:rtl");
  const tab = page.getByRole("tab", { name: "Notes" });
  await tab.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("tab", { name: "Photos" })).toHaveAttribute("aria-selected", "true");
});
test("validation identifies the field and clears on correction", async ({ page }) => {
  await openStory(page, "examples--settings");
  const email = page.getByRole("textbox", { name: /Email address/ });
  const save = page.getByRole("button", { name: "Save preferences" });
  await save.click();
  await expect(email).toBeFocused();
  await expect(email).toHaveAccessibleDescription(/Enter an email/);
  await email.fill("editor@example.org");
  await expect(email).not.toHaveAttribute("aria-invalid", "true");
  await expect(email).not.toHaveAccessibleDescription(/Enter an email/);
  await save.click();
  await expect(page.getByRole("status").getByText("Preferences saved.", { exact: true })).toBeVisible();
});
test("signing in uses the words of a real form and keeps the notice about the guide outside it", async ({ page }) => {
  await openStory(page, "examples--sign-in");
  const form = page.locator("form");
  await expect(page.getByText(/This preview sends neither to a server/).first()).toBeVisible();
  await expect(form).not.toContainText(/preview|sample|demo/i);
  await page.getByRole("textbox", { name: /Email address/ }).fill("editor@example.org");
  const password = page.getByLabel(/^Password/);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(password).toBeFocused();
  await expect(password).toHaveAccessibleDescription("Enter your password.");
  await password.fill("estuary");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("status").getByText("Signed in.", { exact: true })).toBeVisible();
});
test("article keeps the page narrow with doubled text and wide code", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await openStory(page, "examples--article");
  await page.addStyleTag({
    content:
      "html{font-size:200%} article *{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important} article p{margin-bottom:2em!important}",
  });
  await page.locator("summary").first().click();
  await expect(page.getByRole("region", { name: "Sample in CSV format" })).toHaveAttribute("tabindex", "0");
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);
});
test("focus remains distinct with forced colors", async ({ browserName, page }) => {
  test.skip(browserName !== "chromium", "Chromium emulates Windows forced colors.");
  await page.emulateMedia({ forcedColors: "active" });
  await openStory(page, "patterns--fields");
  const checkbox = page.getByRole("checkbox", { name: "Include the original photographs" });
  await checkbox.focus();
  await expect(checkbox).toHaveCSS("outline-style", "solid");
  await expect(checkbox).toBeChecked();
  await page.keyboard.press("Space");
  await expect(checkbox).not.toBeChecked();
});
// Safari does not focus a button that is clicked, so a click has to return the focus as well as the keyboard does.
for (const opened of ["the keyboard", "a click"] as const)
  test(`portaled overlays opened with ${opened} retain names, focus and contrast`, async ({ page, browserName }) => {
    await openStory(page, "patterns--overlays", "appearance:dark;accent:amber;direction:ltr");
    for (const [trigger, selector, name] of [
      ["Show filters", '[role="dialog"]', "Filters"],
      ["More actions", '[role="menu"]', "More actions"],
      ["Station details", '[role="dialog"]', "Station details"],
    ] as const) {
      const button = page.getByRole("button", { name: trigger });
      if (opened === "a click") await button.click();
      else await button.press("Enter");
      await expect(page.locator(selector)).toBeVisible();
      await expect(page.locator(selector)).toHaveAccessibleName(name);
      if (browserName === "chromium") {
        // A panel that is still fading in has less contrast.
        await page.waitForFunction(() =>
          document.getAnimations().every((one) => !(one instanceof CSSAnimation && one.animationName === "aq-fade")),
        );
        const results = await new AxeBuilder({ page })
          .include(selector)
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
          .analyze();
        expect(results.violations.map(({ id, nodes }) => [id, nodes.map((n) => n.failureSummary)])).toEqual([]);
      }
      await page.keyboard.press("Escape");
      await expect(page.locator(selector)).toHaveCount(0);
      await expect(button).toBeFocused();
    }
  });

test("link buttons and native buttons vertically center short and wrapping labels", async ({ page }) => {
  for (const [id, role, name] of [
    ["start-here--introduction", "link", "Get started"],
    ["components-actions-button--playground", "button", "Save changes"],
  ] as const) {
    await openStory(page, id);
    const control = page.getByRole(role, { name, exact: true });
    for (const width of [undefined, "6rem"]) {
      if (width) await control.evaluate((el, w) => (el.style.width = w), width);
      const delta = await control.evaluate((el) => {
        const box = el.getBoundingClientRect();
        const label = el.querySelector(".aq-button-label")!.getBoundingClientRect();
        return label.top + label.height / 2 - (box.top + box.height / 2);
      });
      expect(Math.abs(delta), name + " offset in CSS pixels: " + delta).toBeLessThanOrEqual(0.5);
    }
  }
});
