import type { ReactNode } from "react";
import { expect, onTestFinished, test } from "vitest";
import { commands, page, server } from "vitest/browser";

import { Progress, RingProgress } from "../src/index.js";
import { allowSystemMotion } from "./moving-parts.js";
import { render } from "./render.js";

const bar = () => page.getByRole("progressbar", { name: "Import" }).element();
const piece = () => document.querySelector(".aq-waiting")!;
const box = (element: Element) => element.getBoundingClientRect();
const style = (element: Element) => getComputedStyle(element);
/** The painted part of a section, in pixels from the edges of the section. */
function painted(element: Element) {
  const { width, height } = box(element);
  const [top, right = top, bottom = top, left = right] = style(element)
    .clipPath.replace(/^inset\(| round.*|\)$/g, "")
    .split(" ") as [string, ...string[]];
  const inset = (value: string, length: number) => (parseFloat(value) / (value.endsWith("%") ? 100 : length)) * length;
  return {
    left: inset(left!, width),
    right: width - inset(right!, width),
    top: inset(top, height),
    bottom: height - inset(bottom!, height),
  };
}
const views: { name: string; show: (value?: number) => ReactNode }[] = [
  {
    name: "Progress",
    show: (value) => <Progress aria-label="Import" value={value} indeterminate={value === undefined} />,
  },
  {
    name: "Progress.Section",
    show: (value) => (
      <Progress.Root>
        <Progress.Section aria-label="Import" value={value} indeterminate={value === undefined} />
      </Progress.Root>
    ),
  },
  {
    name: "RingProgress",
    show: (value) => (
      <RingProgress
        aria-label="Import"
        sections={value === undefined ? [] : [{ value, color: "jade" }]}
        indeterminate={value === undefined}
      />
    ),
  },
];

test.for(views)("$name is a progress bar without a value until one is known", async ({ show }) => {
  const { rerender } = await render(show());
  const element = bar();
  for (const name of ["aria-valuenow", "aria-valuetext"]) expect(element.hasAttribute(name)).toBe(false);
  expect(await commands.audit()).toEqual([]);
  await rerender(show(62));
  // The same element, so screen readers keep their place.
  expect(bar()).toBe(element);
  expect(element.getAttribute("aria-valuenow")).toBe("62");
  expect(document.querySelector(".aq-waiting")).toBeNull();
});

test("a section can leave its semantics to the application", async () => {
  await render(
    <Progress.Root>
      <Progress.Section indeterminate withAria={false} />
    </Progress.Root>,
  );
  expect(piece().hasAttribute("role")).toBe(false);
});

for (const [name, direction, vertical] of [
  ["left to right", "ltr", false],
  ["right to left", "rtl", false],
  ["bottom to top", "ltr", true],
] as const)
  test(`a short piece glides from ${name}`, async () => {
    await allowSystemMotion();
    await render(
      <Progress
        aria-label="Import"
        indeterminate
        {...(vertical && { orientation: "vertical" as const, style: { blockSize: 200 } })}
      />,
      { direction },
    );
    const [animation] = piece().getAnimations();
    animation!.pause();
    const at = (part: number) => {
      animation!.currentTime = 1500 * part;
      const { left, right, top, bottom } = painted(piece());
      const length = vertical ? box(piece()).height : box(piece()).width;
      // Measured from the side where the track starts.
      const [from, to] = vertical ? [length - bottom, length - top] : [left, right];
      const [start, end] = direction === "rtl" ? [length - to, length - from] : [from, to];
      return [start / length, end / length];
    };
    // It starts and ends out of sight, and keeps its length on the way.
    expect(at(0)[1]).toBeCloseTo(0, 2);
    expect(at(0.5)[0]).toBeCloseTo(0.35, 2);
    expect(at(0.5)[1]).toBeCloseTo(0.65, 2);
    expect(at(0.9999)[0]).toBeCloseTo(1, 2);
  });

test.for(views)("$name moves on from where its piece is", async ({ show }) => {
  await allowSystemMotion();
  const { rerender } = await render(show());
  const element = piece();
  const [animation] = element.getAnimations();
  animation!.pause();
  animation!.currentTime = 900;
  const property = element.tagName === "circle" ? "strokeDashoffset" : "clipPath";
  const held = style(element)[property];
  await rerender(show(62));
  const next = element.getAnimations().find((item) => !("transitionProperty" in item) && !("animationName" in item))!;
  expect(next).toBeDefined();
  const { duration, easing } = next.effect!.getComputedTiming();
  expect([duration, easing]).toEqual([120, expect.stringContaining("cubic-bezier(0.22, 1, 0.36, 1)")]);
  next.pause();
  next.currentTime = 0;
  expect(style(element)[property]).toBe(held);
  next.finish();
  if (property === "clipPath") expect(style(element).clipPath).toBe("none");
});

test("with reduced motion a value takes over at once", async () => {
  const { rerender } = await render(views[0]!.show());
  const element = piece();
  await rerender(views[0]!.show(62));
  expect(element.getAnimations()).toEqual([]);
});

test("a piece between known shares takes only the space that they leave", async () => {
  const show = (value?: number) => (
    <Progress.Root w={400} size="xl">
      <Progress.Section value={30} aria-label="Read">
        <Progress.Label>30%</Progress.Label>
      </Progress.Section>
      <Progress.Section value={value} indeterminate={value === undefined} aria-label="Import">
        <Progress.Label>Rest</Progress.Label>
      </Progress.Section>
      <Progress.Section value={15} aria-label="Failed" />
    </Progress.Root>
  );
  const { rerender } = await render(show());
  const widths = () =>
    ["Read", "Import", "Failed"].map((name) => box(document.querySelector(`[aria-label=${name}]`)!).width);
  expect(widths().map(Math.round)).toEqual([120, 220, 60]);
  expect(page.getByText("Rest").query()).toBeNull();
  await expect.element(page.getByText("30%")).toBeVisible();
  await rerender(show(20));
  await expect.poll(() => widths().map(Math.round)).toEqual([120, 80, 60]);
  await expect.element(page.getByText("Rest")).toBeVisible();
});

test("paper shows a piece that stands still", async () => {
  await allowSystemMotion();
  await render(views[0]!.show());
  onTestFinished(() => commands.media("screen"));
  await commands.media("print");
  expect(style(piece()).animationName).toBe("none");
  const { left, right } = painted(piece());
  expect((right - left) / box(piece()).width).toBeCloseTo(0.3, 2);
});

test.skipIf(server.browser === "webkit")("forced colors keep the piece visible", async () => {
  await render(views[0]!.show());
  onTestFinished(() => commands.forcedColors("none"));
  await commands.forcedColors("active");
  const probe = document.body.appendChild(document.createElement("i"));
  probe.style.backgroundColor = "Highlight";
  expect(style(piece()).backgroundColor).toBe(style(probe).backgroundColor);
  probe.remove();
});
