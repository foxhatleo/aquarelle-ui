import { expect, onTestFinished, test } from "vitest";
import { commands, page, server, userEvent } from "vitest/browser";

import { Spoiler, type SpoilerProps } from "../src/index.js";
import { allowSystemMotion } from "./moving-parts.js";
import { render } from "./render.js";

const lines = Array.from({ length: 6 }, (_, i) => <div key={i}>Line {i + 1}</div>);
const show = ({ fontSize = 16, ...props }: Partial<SpoilerProps> & { fontSize?: number } = {}) => (
  <div style={{ fontSize, lineHeight: 1.5 }}>
    <Spoiler showLabel="More" hideLabel="Less" {...props}>
      {props.children ?? lines}
    </Spoiler>
  </div>
);
const content = () => page.getByRole("region").element();
const box = (element: Element) => element.getBoundingClientRect();
const more = page.getByRole("button", { name: "More" });
/** Whether the end of the content fades. The mask of an open spoiler is one line taller, which moves the fade outside. */
function fades() {
  const { maskImage, maskSize } = getComputedStyle(content());
  return maskImage !== "none" && maskSize === "100% 100%";
}

test("the last line fades only while something is hidden", async () => {
  const { rerender } = await render(show({ maxHeight: 60 }));
  await expect.element(more).toBeVisible();
  expect(fades()).toBe(true);
  await userEvent.click(more);
  await expect.element(page.getByRole("button", { name: "Less" })).toBeVisible();
  expect(fades()).toBe(false);
  await userEvent.click(page.getByRole("button", { name: "Less" }));
  await expect.poll(fades).toBe(true);
  // Content that now fits has neither a fade nor a button.
  await rerender(show({ maxHeight: 60, children: "Line 1" }));
  await expect.element(page.getByRole("button")).not.toBeInTheDocument();
  expect(getComputedStyle(content()).maskImage).toBe("none");
});

for (const [fontSize, maxHeight, height] of [
  [16, 60, 48],
  [14, 48, 42],
  [14, undefined, 84],
  [16, 20, 24],
] as const)
  test(`${maxHeight ?? "the default"} pixels of ${fontSize}px text end with a whole line above the control`, async () => {
    await render(show({ fontSize, ...(maxHeight && { maxHeight }) }));
    await expect.element(more).toBeVisible();
    await expect.poll(() => box(content()).height).toBeCloseTo(height, 1);
    expect(box(more.element()).top).toBeCloseTo(box(content()).bottom, 1);
  });

test("a height from the theme is cut after a whole line too", async () => {
  await render(show(), { extendTheme: { components: { Spoiler: { defaultProps: { maxHeight: 60 } } } } });
  await expect.element(more).toBeVisible();
  await expect.poll(() => box(content()).height).toBeCloseTo(48, 1);
});

test("focus inside is never dimmed", async () => {
  await render(
    show({
      maxHeight: 48,
      children: [
        <a key="link" href="#log">
          Log
        </a>,
        ...lines,
      ],
    }),
  );
  await expect.element(more).toBeVisible();
  expect(fades()).toBe(true);
  page.getByRole("link").element().focus();
  expect(fades()).toBe(false);
  more.element().focus();
  expect(fades()).toBe(true);
});

test("paper and forced colors show the content without a mask", async () => {
  await render(show({ maxHeight: 48 }));
  await expect.element(more).toBeVisible();
  const mask = () => getComputedStyle(content()).maskImage;
  expect(mask()).not.toBe("none");
  onTestFinished(() => commands.media("screen"));
  await commands.media("print");
  expect(mask()).toBe("none");
  await commands.media("screen");
  // WebKit has no such mode.
  if (server.browser === "webkit") return;
  onTestFinished(() => commands.forcedColors("none"));
  await commands.forcedColors("active");
  expect(mask()).toBe("none");
});

test("the fade leaves in step with the height", async () => {
  await allowSystemMotion();
  await render(show({ maxHeight: 48 }));
  await expect.element(more).toBeVisible();
  const running = () =>
    content()
      .getAnimations()
      .map((animation) => {
        const { duration, easing } = animation.effect!.getComputedTiming();
        const { transitionProperty } = animation as CSSTransition;
        return [transitionProperty.replace("-webkit-", ""), duration, easing].join(" ");
      })
      .toSorted();
  // Read in the same task as the press, so that a slow machine cannot miss them.
  (more.element() as HTMLElement).click();
  await expect.poll(running, { interval: 5 }).toHaveLength(2);
  const [mask, height] = running();
  expect(height).toMatch(/^max-height 180 /);
  expect(mask).toBe(height!.replace(/max-height|mask-size/, "mask-size"));
});
