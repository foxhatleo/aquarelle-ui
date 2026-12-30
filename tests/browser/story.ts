import { expect, type Locator, type Page } from "@playwright/test";
export async function story(page: Page, id: string) {
  await page.goto("/iframe.html?viewMode=story&externalAudit=1&id=" + id + "&globals=appearance:light;accent:aqua");
  await expect(page.locator("#storybook-root")).toHaveAttribute("data-completed", id, { timeout: 8000 });
  await page.evaluate(() => document.fonts.ready);
}
/** Where a piece of an element's text starts on the page, whatever the direction around it. */
export function leftOf(element: Locator, piece: string) {
  return element.evaluate((root, wanted) => {
    const texts = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
      const at = texts.currentNode.textContent!.indexOf(wanted);
      if (at < 0) continue;
      const range = document.createRange();
      range.setStart(texts.currentNode, at);
      range.setEnd(texts.currentNode, at + wanted.length);
      return range.getBoundingClientRect().left;
    }
    throw new Error("No text " + wanted);
  }, piece);
}
