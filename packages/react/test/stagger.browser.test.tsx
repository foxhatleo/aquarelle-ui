import type { ReactNode } from "react";
import { expect, test } from "vitest";

import "../src/motion/styles.css";
import { Button } from "../src/index.js";
import { Reveal } from "../src/motion/index.js";
import { allowMotion } from "./motion.js";
import { render } from "./render.js";

const panel = () => document.querySelector<HTMLElement>(".aq-reveal")!;
const items = () => Array.from(document.querySelectorAll("li"));
const entries = (count: number) => (
  <ol>
    {Array.from({ length: count }, (_, index) => (
      <li key={index}>Reading {index + 1}</li>
    ))}
  </ol>
);
/** The item animations that run now, with the element each one moves. */
const arriving = () =>
  panel()
    .getAnimations({ subtree: true })
    .filter((animation) => (animation as CSSAnimation).animationName === "aq-reveal-item")
    .map((animation) => ({ animation, target: (animation.effect as KeyframeEffect).target as HTMLElement }));
const view = (visible: boolean, children: ReactNode = entries(9)) => (
  <Reveal visible={visible} stagger>
    {children}
  </Reveal>
);
async function open(children?: ReactNode) {
  allowMotion();
  const result = await render(view(false, children));
  expect(panel().getBoundingClientRect().height).toBe(0);
  await result.rerender(view(true, children));
  return result;
}
const settled = () =>
  Promise.all(
    panel()
      .getAnimations({ subtree: true })
      .map((animation) => animation.finished),
  );

test("a longer list arrives one entry at a time", async () => {
  await open();
  expect(arriving().map(({ target }) => target)).toEqual(items());
  const delays = arriving().map(({ animation }) => Math.round(animation.effect!.getTiming().delay!));
  expect(delays).toEqual([0, 25, 50, 75, 100, 125, 150, 175, 175]);
  // The entries fade by themselves, so the space around them does not fade as well.
  expect(getComputedStyle(panel()).opacity).toBe("1");
  await settled();
  for (const item of items()) expect(getComputedStyle(item).opacity).toBe("1");
});

test("a panel fades on the same clock as its space", async () => {
  allowMotion();
  const { rerender } = await render(<Reveal visible={false}>North Jetty</Reveal>);
  expect(panel().getBoundingClientRect().height).toBe(0);
  await rerender(<Reveal visible>North Jetty</Reveal>);
  const timing = (property: string) =>
    panel()
      .getAnimations()
      .find((animation) => (animation as CSSTransition).transitionProperty === property)!
      .effect!.getTiming();
  const [fade, space] = [timing("opacity"), timing("grid-template-rows")];
  expect(fade.duration).toBe(space.duration);
  expect(fade.easing).toBe(space.easing);
});

const nested = (visible: boolean) => (
  <>
    <style>{"@layer aquarelle { .control { transition: background-color 1s } }"}</style>
    <Button className="control">Save</Button>
    <Reveal visible={visible}>
      <div data-fill style={{ blockSize: 400 }} />
    </Reveal>
  </>
);

test("controls placed in a staggered panel keep their own motion", async () => {
  const { rerender } = await open(nested(false));
  const control = document.querySelector<HTMLElement>(".control")!;
  expect(arriving().map(({ target }) => target)).toContain(control);
  expect(getComputedStyle(control).transitionProperty).toBe("background-color");
  await settled();
  const inner = document.querySelector<HTMLElement>(".aq-reveal .aq-reveal")!;
  expect(inner.getBoundingClientRect().height).toBe(0);
  await rerender(view(true, nested(true)));
  const moving = inner.getAnimations();
  for (const animation of moving) {
    animation.pause();
    animation.currentTime = 40;
  }
  const { height } = inner.getBoundingClientRect();
  expect(height).toBeGreaterThan(20);
  expect(height).toBeLessThan(380);
  expect(getComputedStyle(inner).overflowY).toBe("clip");
});

test("a nested panel opens with its own motion while the entries around it arrive", async () => {
  const { rerender } = await open(nested(false));
  const inner = document.querySelector<HTMLElement>(".aq-reveal .aq-reveal")!;
  for (const { animation } of arriving()) animation.pause();
  expect(arriving().map(({ target }) => target)).not.toContain(inner);
  await rerender(view(true, nested(true)));
  expect(panel().hasAttribute("data-stagger")).toBe(true);
  expect(getComputedStyle(inner).animationName).toBe("aq-reveal-clip");
  expect(inner.getAnimations().map((animation) => (animation as CSSAnimation).animationName)).toContain(
    "aq-reveal-clip",
  );
  expect(getComputedStyle(inner).overflowY).toBe("clip");
});

test("a panel that is open from the start does not animate its entries", async () => {
  allowMotion();
  const { rerender } = await render(view(true));
  expect(arriving()).toEqual([]);
  await rerender(view(false));
  await rerender(view(true));
  expect(arriving()).toHaveLength(9);
});

test("entries do not arrive again when a tab shows their panel again", async () => {
  const { container } = await open();
  await settled();
  await expect.poll(() => panel().hasAttribute("data-stagger")).toBe(false);
  container.style.display = "none";
  expect(panel().getClientRects()).toHaveLength(0);
  container.style.display = "";
  expect(panel().getClientRects()).toHaveLength(1);
  expect(arriving()).toEqual([]);
});

test("entries still arriving leave with their panel", async () => {
  const { rerender } = await open();
  for (const { animation } of arriving()) {
    animation.pause();
    animation.currentTime = 60;
  }
  const last = () => getComputedStyle(items().at(-1)!).opacity;
  expect(last()).toBe("0");
  await rerender(view(false));
  // It must not flash while the panel fades.
  expect(last()).toBe("0");
  for (const { animation } of arriving()) animation.play();
  await settled();
  await expect.poll(() => panel().hasAttribute("data-stagger")).toBe(false);
  // They arrive again the next time.
  await rerender(view(true));
  expect(arriving()).toHaveLength(9);
});

test("turning on stagger does not move the entries of an open panel", async () => {
  allowMotion();
  const plain = (visible: boolean, stagger: boolean) => (
    <Reveal visible={visible} stagger={stagger}>
      {entries(3)}
    </Reveal>
  );
  const { rerender } = await render(plain(false, false));
  await rerender(plain(true, false));
  await rerender(plain(true, true));
  expect(arriving()).toEqual([]);
});
