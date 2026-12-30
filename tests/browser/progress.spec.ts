import { expect, test, type Page } from "@playwright/test";

import { story } from "./story.js";

/** Colors one fifth and four fifths of the way along each bar, plus the system colors they should use. */
async function sample(page: Page, name: string) {
  const image = (await page.getByRole("progressbar", { name }).screenshot()).toString("base64");
  return page.evaluate(async (data) => {
    const picture = new Image();
    picture.src = "data:image/png;base64," + data;
    await picture.decode();
    const canvas = Object.assign(document.createElement("canvas"), { width: picture.width, height: picture.height });
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No canvas");
    context.drawImage(picture, 0, 0);
    const at = (part: number) =>
      Array.from(context.getImageData(picture.width * part, picture.height / 2, 1, 1).data.slice(0, 3));
    // WebKit's highlight is translucent, so paint it over the canvas color as the bar does.
    const system = (color: string) => {
      for (const layer of ["Canvas", color]) {
        context.fillStyle = layer;
        context.fillRect(0, 0, 1, 1);
      }
      return Array.from(context.getImageData(0, 0, 1, 1).data.slice(0, 3));
    };
    return { filled: at(0.2), remaining: at(0.8), highlight: system("Highlight"), canvas: system("Canvas") };
  }, image);
}
const distance = (a: number[], b: number[]) => Math.max(...a.map((channel, i) => Math.abs(channel - (b[i] ?? 0))));

test("a native progress bar keeps a visible fill and outline in forced colors", async ({ page }) => {
  await story(page, "components-typography-and-reading-readingprogress--playground");
  await page.emulateMedia({ forcedColors: "active" });
  const name = "Report progress";
  const { filled, remaining, highlight, canvas } = await sample(page, name);
  expect(distance(filled, highlight), `The fill is ${filled.join(" ")}`).toBeLessThanOrEqual(4);
  expect(distance(remaining, canvas), `The track is ${remaining.join(" ")}`).toBeLessThanOrEqual(4);
  await expect(page.getByRole("progressbar", { name })).toHaveCSS("border-top-width", "1px");
});
