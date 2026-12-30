import { beforeEach, expect, test } from "vitest";
import { page } from "vitest/browser";

import "../src/motion/styles.css";
import { Disclosure } from "../src/motion/index.js";
import { allowMotion } from "./motion.js";
import { render } from "./render.js";

const trigger = () => page.getByRole("button").element() as HTMLElement;
const height = () => document.querySelector(".aq-disclosure")!.getBoundingClientRect().height;
const panel = () => document.querySelector<HTMLElement>(".aq-reveal")!;
/** The lines of an element's text. */
function text(element: Element) {
  const range = document.createRange();
  range.selectNodeContents(element);
  return Array.from(range.getClientRects());
}
beforeEach(() => page.viewport(800, 600));

for (const direction of ["ltr", "rtl"] as const) {
  for (const width of [600, 280]) {
    test(`a disclosure lines up with the text around it at ${width}px in ${direction}`, async () => {
      await render(
        <main dir={direction} style={{ inlineSize: width }}>
          <Disclosure label="How were the readings at the harbour checked" defaultExpanded>
            <p data-answer style={{ margin: 0 }}>
              The evening team compared them with the gauge at the pier
            </p>
          </Disclosure>
        </main>,
      );
      const start = (box: DOMRect) => (direction === "rtl" ? -box.right : box.left);
      const main = document.querySelector("main")!;
      const chevron = trigger().querySelector("svg")!.getBoundingClientRect();
      expect(Math.abs(start(chevron) - start(main.getBoundingClientRect()))).toBeLessThanOrEqual(1);
      const label = text(trigger().querySelector(".aq-button-label")!);
      const answer = text(document.querySelector("[data-answer]")!);
      if (width === 280) expect(label.length).toBeGreaterThan(1);
      for (const line of [...label, ...answer]) expect(Math.abs(start(line) - start(label[0]!))).toBeLessThanOrEqual(1);
      expect(main.scrollWidth).toBeLessThanOrEqual(width);
    });
  }
}

test("a dialog or panel around a disclosure cannot cut off its focus ring", async () => {
  await render(<Disclosure label="Details">North Jetty</Disclosure>);
  trigger().focus();
  const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(trigger());
  expect([outlineStyle, outlineWidth, outlineOffset]).toEqual(["solid", "2px", "-2px"]);
});

for (const effect of ["expand", "fade"] as const) {
  test(`${effect} moves the page once for the panel and its gap`, async () => {
    allowMotion();
    await render(
      <Disclosure label="Details" effect={effect}>
        North Jetty
      </Disclosure>,
    );
    const closed = height();
    // The page makes room for the words only. The box of the button reaches into the space around them.
    expect(closed).toBeCloseTo(19.6, 0);
    expect(trigger().getBoundingClientRect().height).toBeCloseTo(28, 0);
    const press = async () => {
      trigger().click();
      await Promise.resolve();
      // Hold the change at its first moment.
      const moving = panel().getAnimations();
      expect(moving.length).toBeGreaterThan(0);
      for (const animation of moving) {
        animation.pause();
        animation.currentTime = 0;
      }
      return async () => {
        for (const animation of moving) animation.play();
        await Promise.all(moving.map((animation) => animation.finished));
      };
    };
    let finish = await press();
    // Fade takes its space at once.
    if (effect === "expand") expect(height()).toBeCloseTo(closed, 1);
    await finish();
    const opened = height();
    expect(opened - closed).toBeGreaterThan(30);
    finish = await press();
    expect(height()).toBeCloseTo(opened, 1);
    await finish();
    expect(height()).toBe(closed);
    expect(panel().getBoundingClientRect().height).toBe(0);
  });
}
