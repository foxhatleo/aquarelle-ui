import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import "../src/motion/styles.css";
import { Disclosure, Reveal, type Effect } from "../src/motion/index.js";
import { allowMotion } from "./motion.js";
import { render } from "./render.js";

const reveal = (container: Element) => container.querySelector<HTMLElement>(".aq-reveal")!;
const settled = (panel: Element) => Promise.all(panel.getAnimations().map((animation) => animation.finished));

test.for<Effect>(["expand", "slide", "scale"])("%s fills its space while it opens and closes", async (effect) => {
  allowMotion();
  const view = (visible: boolean) => (
    <Reveal visible={visible} effect={effect}>
      <div data-fill style={{ blockSize: 400 }} />
    </Reveal>
  );
  const { container, rerender } = await render(view(false));
  const panel = reveal(container);
  // Reading the closed layout also gives the opening transition its starting point.
  expect(panel.getBoundingClientRect().height).toBe(0);
  for (const visible of [true, false]) {
    await rerender(view(visible));
    const moving = panel.getAnimations();
    expect(moving.length).toBeGreaterThan(0);
    for (const animation of moving) {
      animation.pause();
      animation.currentTime = 40;
    }
    // A closing panel is inert, which also hides it from hit testing.
    panel.inert = false;
    const box = panel.getBoundingClientRect();
    expect(box.height).toBeGreaterThan(20);
    expect(box.height).toBeLessThan(380);
    const at = (y: number) => document.elementFromPoint(box.x + box.width / 2, y);
    expect(at(box.bottom - 2)).toHaveAttribute("data-fill");
    expect(at(box.bottom + 2)).not.toHaveAttribute("data-fill");
    for (const animation of moving) animation.play();
    await settled(panel);
    panel.inert = !visible;
  }
  expect(panel.getBoundingClientRect().height).toBe(0);
});

test("an open panel leaves focus rings and shadows whole at rest", async () => {
  allowMotion();
  const { container } = await render(
    <Disclosure label="Details">
      <input aria-label="Station" style={{ inlineSize: "100%" }} />
    </Disclosure>,
  );
  await userEvent.click(page.getByRole("button", { name: "Details" }));
  const panel = reveal(container);
  await settled(panel);
  await expect.element(page.getByRole("textbox", { name: "Station" })).toBeVisible();
  for (const node of [panel, panel.firstElementChild!]) {
    const { overflowX, overflowY } = getComputedStyle(node);
    expect([overflowX, overflowY]).toEqual(["visible", "visible"]);
  }
});

test("fade never clips a panel while it appears or disappears", async () => {
  allowMotion();
  const view = (visible: boolean) => (
    <Reveal visible={visible} effect="fade">
      <input aria-label="Station" />
    </Reveal>
  );
  const { container, rerender } = await render(view(false));
  const panel = reveal(container);
  const overflow = () => {
    const { overflowX, overflowY } = getComputedStyle(panel);
    return [overflowX, overflowY];
  };
  expect(overflow()).toEqual(["clip", "clip"]);
  for (const visible of [true, false]) {
    await rerender(view(visible));
    const fading = panel.getAnimations();
    expect(fading.length).toBeGreaterThan(0);
    for (const animation of fading) {
      animation.pause();
      animation.currentTime = 40;
    }
    expect(panel.getBoundingClientRect().height).toBeGreaterThan(10);
    expect(overflow(), visible ? "appearing" : "disappearing").toEqual(["visible", "visible"]);
    for (const animation of fading) animation.play();
    await settled(panel);
  }
  expect(overflow()).toEqual(["clip", "clip"]);
});

test("only a closed panel clips its content sideways", async () => {
  allowMotion();
  const view = (visible: boolean) => (
    <Reveal visible={visible}>
      <div style={{ inlineSize: 3000, blockSize: 40 }} />
    </Reveal>
  );
  const { container, rerender } = await render(view(false));
  const panel = reveal(container);
  const root = document.documentElement;
  expect(root.scrollWidth).toBe(root.clientWidth);
  expect(panel.getBoundingClientRect().height).toBe(0);
  await rerender(view(true));
  for (const animation of panel.getAnimations()) animation.pause();
  const { overflowX, overflowY } = getComputedStyle(panel);
  expect([overflowX, overflowY]).toEqual(["visible", "clip"]);
  expect(panel.getBoundingClientRect().width).toBeLessThanOrEqual(root.clientWidth);
});

test("a long word wraps inside an open panel", async () => {
  const { container } = await render(
    <div style={{ inlineSize: 200 }}>
      <Reveal visible>{"observation".repeat(12)}</Reveal>
    </div>,
  );
  const panel = reveal(container);
  expect(panel.scrollWidth).toBe(panel.clientWidth);
});

test("reduced motion opens a panel at once", async () => {
  const view = (visible: boolean) => <Reveal visible={visible}>North Jetty</Reveal>;
  const { container, rerender } = await render(view(false));
  await rerender(view(true));
  expect(reveal(container).getAnimations()).toEqual([]);
  await expect.element(page.getByText("North Jetty")).toBeVisible();
});
