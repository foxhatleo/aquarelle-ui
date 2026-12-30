import "../src/editorial/styles.css";
import "../src/forms/styles.css";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import { ReadingProgress } from "../src/editorial/index.js";
import { UploadQueue } from "../src/forms/index.js";
import { Progress, RingProgress } from "../src/index.js";
import { render } from "./render.js";

/** The painted color part of the way along a bar. Browsers do not expose the parts of a native one. */
async function pixel(name: string, along: number) {
  const image = new Image();
  image.src = "data:image/png;base64," + (await page.getByRole("progressbar", { name }).screenshot({ save: false }));
  await image.decode();
  const canvas = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height });
  const context = canvas.getContext("2d")!;
  context.drawImage(image, 0, 0);
  const at = context.getImageData(Math.floor(image.width * along), Math.floor(image.height / 2), 1, 1);
  return Array.from(at.data.slice(0, 3));
}
function role(name: string) {
  const hex = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
}
/** Compare a painted color with a token. A screenshot can round a channel by a few steps. */
function expectColor(actual: number[], token: string, part: string) {
  const distance = Math.max(...role(token).map((channel, i) => Math.abs(channel - actual[i]!)));
  expect(distance, `${part} is rgb(${actual.join(", ")})`).toBeLessThanOrEqual(4);
}

for (const preference of ["light", "dark"] as const) {
  test(`${preference} bars of an article and of a file paint the accent on a quiet track`, async () => {
    await render(
      <>
        <ReadingProgress articleId="none" value={40} label="Report" />
        <UploadQueue label="Photos" upload={(_, { report }) => new Promise(() => report(40))} />
      </>,
      { appearance: preference },
    );
    await userEvent.upload(page.getByLabelText("Add files"), new File(["a"], "gauge.txt"));
    await expect.element(page.getByRole("progressbar", { name: /gauge/ })).toHaveAttribute("aria-valuenow", "40");
    expectColor(await pixel("Report", 0.2), "--aq-accent", "The filled part");
    expectColor(await pixel("Report", 0.7), "--aq-border", "The remaining part");
    // The bar of a file is a Progress. Its element with the role is the filled part, and the track is around it.
    expectColor(await pixel("gauge.txt", 0.5), "--aq-accent-fill", "The arrived part");
    const track = page.getByRole("progressbar", { name: /gauge/ }).element().parentElement!;
    expect(getComputedStyle(track).backgroundColor).toBe(`rgb(${role("--aq-border").join(", ")})`);
  });

  test(`${preference} progress components share the track color`, async () => {
    await render(
      <>
        <Progress value={40} className="simple" />
        <Progress.Root className="compound">
          <Progress.Section value={40} />
        </Progress.Root>
        <RingProgress sections={[]} className="ring" />
      </>,
      { appearance: preference },
    );
    const track = `rgb(${role("--aq-border").join(", ")})`;
    const style = (selector: string) => getComputedStyle(document.querySelector(selector)!);
    expect(style(".simple").backgroundColor).toBe(track);
    expect(style(".compound").backgroundColor).toBe(track);
    expect(style(".ring circle").stroke).toBe(track);
  });
}
