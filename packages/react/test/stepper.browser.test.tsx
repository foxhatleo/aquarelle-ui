import { beforeEach, expect, test } from "vitest";
import { page } from "vitest/browser";

import { Stepper, type StepperProps } from "../src/index.js";
import { all, schemes, token } from "./contrast.js";
import { applyMedia } from "./media.js";
import { render } from "./render.js";

beforeEach(() => page.viewport(1000, 800));

const steps = (props: Pick<StepperProps, "orientation" | "size"> = {}) => (
  <Stepper defaultActive={1} {...props}>
    <Stepper.Step label="Collect" description="Station details" />
    <Stepper.Step label="Review" description="Names and dates" />
    <Stepper.Step label="Publish" description="Share it" />
  </Stepper>
);
const circles = () => all(".mantine-Stepper-stepIcon");
const labels = () => all(".mantine-Stepper-stepLabel");
const box = (element: Element) => element.getBoundingClientRect();
const middle = (element: Element) => box(element).top + box(element).height / 2;
/** The middle of the first line of a label, wherever the rest wraps. */
const line = (element: Element) => {
  const range = document.createRange();
  range.selectNodeContents(element);
  const [first] = Array.from(range.getClientRects());
  return first!.top + first!.height / 2;
};

for (const orientation of ["horizontal", "vertical"] as const) {
  test(`circles, numbers and labels of a ${orientation} stepper have the size of interface text`, async () => {
    await render(steps({ orientation }));
    for (const circle of circles()) {
      const { borderWidth, fontSize, fontWeight } = getComputedStyle(circle);
      expect.soft([box(circle).width, box(circle).height]).toEqual([24, 24]);
      expect.soft([borderWidth, fontSize, fontWeight]).toEqual(["1px", "12px", "600"]);
    }
    for (const label of labels()) {
      const { fontSize, lineHeight } = getComputedStyle(label);
      expect.soft([fontSize, parseFloat(lineHeight)]).toEqual(["14px", expect.closeTo(19.6, 1)]);
    }
    for (const text of all(".mantine-Stepper-stepDescription"))
      expect.soft(getComputedStyle(text).fontSize).toBe("12px");
    const tick = box(circles()[0]!.querySelector("svg")!);
    expect(tick.width).toBeGreaterThan(12);
    expect(tick.width).toBeLessThan(15);
    // The first line of a label is level with its circle, also with a description below it.
    for (const [index, label] of labels().entries())
      expect.soft(Math.abs(line(label) - middle(circles()[index]!))).toBeLessThanOrEqual(1);
  });

  for (const direction of ["ltr", "rtl"] as const)
    test(`the ${orientation} connectors are thin and meet the center of the circles in ${direction}`, async () => {
      await render(steps({ orientation }), { direction });
      const lines = all(
        orientation === "vertical" ? ".mantine-Stepper-verticalSeparator" : ".mantine-Stepper-separator",
      ).slice(0, 2);
      expect(lines).toHaveLength(2);
      for (const connector of lines) {
        const { left, width, height } = box(connector);
        const circle = box(circles()[0]!);
        expect.soft(orientation === "vertical" ? width : height).toBe(1);
        const distance =
          orientation === "vertical"
            ? left + width / 2 - circle.left - circle.width / 2
            : middle(connector) - middle(circles()[0]!);
        expect.soft(Math.abs(distance)).toBeLessThanOrEqual(0.5);
      }
    });
}

test("the sizes step in proportion", async () => {
  const { rerender } = await render(null);
  const measured = [];
  for (const size of ["xs", "sm", "md", "lg", "xl"] as const) {
    await rerender(steps({ size }));
    const [circle, label] = [circles()[2]!, labels()[2]!];
    measured.push([box(circle).width, getComputedStyle(circle).fontSize, getComputedStyle(label).fontSize]);
  }
  expect(measured).toEqual([
    [20, "11px", "12px"],
    [22, "11px", "12.25px"],
    [24, "12px", "14px"],
    [28, "14px", "15.75px"],
    [30, "15px", "17.5px"],
  ]);
});

for (const appearance of schemes)
  test(`${appearance} the current and the disabled step differ from the next one`, async () => {
    await render(
      <Stepper defaultActive={1}>
        <Stepper.Step label="Collect" />
        <Stepper.Step label="Review" />
        <Stepper.Step label="Publish" />
        <Stepper.Step label="Archive" disabled allowStepSelect={false} />
      </Stepper>,
      { appearance },
    );
    expect(labels().map((label) => getComputedStyle(label).fontWeight)).toEqual(["400", "600", "400", "400"]);
    expect(circles().map((circle) => circle.textContent)).toEqual(["", "2", "3", "4"]);
    expect(circles()[0]!.querySelector("svg")).not.toBeNull();
    expect(getComputedStyle(circles()[1]!).backgroundColor).toBe(token("--aq-accent-subtle"));
    expect(getComputedStyle(circles()[1]!).borderColor).toBe(token("--aq-accent-fill"));
    expect(getComputedStyle(labels()[3]!).color).toBe(token("--aq-text-disabled"));
  });

test("a large icon of the application fits its circle", async () => {
  const icon = (
    <svg width={24} height={24} viewBox="0 0 24 24" data-testid="own">
      <path d="M4 12h16" />
    </svg>
  );
  await render(
    <Stepper active={0}>
      <Stepper.Step label="Collect" icon={icon} />
    </Stepper>,
  );
  expect(box(all("[data-testid=own]")[0]!).width).toBeCloseTo(14.4, 1);
});

test("a whole step is a target for a finger, with its circle level with the connector", async () => {
  await render(
    <Stepper defaultActive={1}>
      <Stepper.Step label="Collect" />
      <Stepper.Step label="Review" />
    </Stepper>,
  );
  applyMedia(/pointer: coarse/, ".aq-step");
  for (const step of all("button")) expect.soft(box(step).height).toBeGreaterThanOrEqual(44);
  expect(Math.abs(middle(all(".mantine-Stepper-separator")[0]!) - middle(circles()[0]!))).toBeLessThanOrEqual(0.5);
});
