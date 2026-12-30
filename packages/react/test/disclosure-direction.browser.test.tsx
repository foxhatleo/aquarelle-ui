import { expect, test } from "vitest";
import { page } from "vitest/browser";

import "../src/motion/styles.css";
import { Button } from "../src/index.js";
import { Disclosure } from "../src/motion/index.js";
import { render, serve } from "./render.js";

const button = (name: string) => page.getByRole("button", { name }).element() as HTMLElement;
const chevron = (name: string) => button(name).querySelector("svg")!.getBoundingClientRect();
/** The direction in which the mark of a closed disclosure points, from its drawn tip. */
const mark = (name: string) => new DOMMatrix(getComputedStyle(button(name).querySelector("svg")!).transform).a;

test("a disclosure follows the direction of the region around it", async () => {
  const { container } = await render(
    <div dir="rtl">
      <Disclosure label="Sources">Harbour gauge</Disclosure>
      <Button>Save</Button>
      <div dir="ltr">
        <Disclosure label="Log">Field notebook</Disclosure>
      </div>
    </div>,
  );
  const region = container.querySelector("[dir=rtl]")!.getBoundingClientRect();
  expect(region.right - chevron("Sources").right).toBeLessThan(24);
  expect(mark("Sources")).toBeCloseTo(-1);
  expect(chevron("Log").left - region.left).toBeLessThan(24);
  expect(mark("Log")).toBeCloseTo(1);
  expect(container.querySelector(".aq-disclosure")).not.toHaveAttribute("dir");
});

test("server markup already follows the document direction", async () => {
  document.documentElement.dir = "rtl";
  try {
    const { container, hydrate } = await serve(<Disclosure label="Sources">Harbour gauge</Disclosure>);
    const { right } = container.getBoundingClientRect();
    const before = chevron("Sources").x;
    expect(right - before).toBeLessThan(40);
    expect(mark("Sources")).toBeCloseTo(-1);
    const errors = await hydrate();
    expect(chevron("Sources").x).toBe(before);
    expect(errors()).toEqual([]);
  } finally {
    document.documentElement.dir = "";
  }
});
