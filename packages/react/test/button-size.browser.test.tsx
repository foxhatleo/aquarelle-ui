import { controlHeights, controlPaddings } from "@aquarelle-ui/tokens";
import { expect, test } from "vitest";
import { page } from "vitest/browser";

import { ActionIcon, Button, MultiSelect, Select, TextInput } from "../src/index.js";
import { applyMedia } from "./media.js";
import { render } from "./render.js";

const sizes = ["xs", "sm", "md", "lg", "xl"] as const;
const compact = ["compact-xs", "compact-sm", "compact-md", "compact-lg", "compact-xl"] as const;
const mark = <svg aria-hidden="true" width="14" height="14" />;
const button = (name: string) => page.getByRole("button", { name, exact: true }).element();
const box = (element: Element) => element.getBoundingClientRect();
const sides = (element: Element) => {
  const { paddingInlineStart, paddingInlineEnd } = getComputedStyle(element);
  return [parseFloat(paddingInlineStart), parseFloat(paddingInlineEnd)];
};
/** The distance from one edge to the next, going from the start of the button to its end. */
const gaps = (parent: Element, parts: readonly Element[]) => {
  const edges = [box(parent).left + 1, ...parts.flatMap((part) => [box(part).left, box(part).right])];
  edges.push(box(parent).right - 1);
  return edges.flatMap((edge, i) => (i % 2 ? [edge - edges[i - 1]!] : []));
};

test("the sides of a button are about a third of its height", async () => {
  await render(
    <>
      {[...sizes, ...compact].map((size) => (
        <Button key={size} size={size}>
          {size}
        </Button>
      ))}
    </>,
  );
  expect(sizes.map((size) => [box(button(size)).height, ...sides(button(size))])).toEqual([
    [28, 8, 8],
    [36, 12, 12],
    [44, 14, 14],
    [48, 16, 16],
    [56, 20, 20],
  ]);
  expect(compact.map((size) => sides(button(size))[0])).toEqual([6, 6, 7, 8, 10]);
  for (const size of sizes) {
    const ratio = parseFloat(controlPaddings[size]) / parseFloat(controlHeights[size]);
    expect.soft(ratio, size).toBeGreaterThan(0.28);
    expect.soft(ratio, size).toBeLessThan(0.36);
  }
});

test("an icon in a small button is no further from the label than from the edge", async () => {
  await render(
    <>
      {[...sizes, ...compact].map((size) => (
        <Button key={size} size={size} leftSection={mark} rightSection={mark}>
          {size}
        </Button>
      ))}
    </>,
  );
  for (const size of [...sizes, ...compact]) {
    const [left, right] = Array.from(button(size).querySelectorAll("svg"));
    const label = button(size).querySelector(".aq-button-label")!;
    const [start, before, after, end] = gaps(button(size), [left!, label, right!]);
    expect.soft(start, size).toBeCloseTo(end!, 0);
    expect.soft(before, size).toBeCloseTo(after!, 0);
    expect.soft(before, size).toBeLessThanOrEqual(start! + 0.1);
    expect.soft(before, size).toBeGreaterThanOrEqual(4);
  }
});

test("a value between the buttons of a group has their sides", async () => {
  await render(
    <>
      <Button.Group>
        <Button>Previous</Button>
        <Button.GroupSection>2 of 8</Button.GroupSection>
      </Button.Group>
      {[...sizes, ...compact].map((size) => (
        <Button.Group key={size}>
          <Button size={size}>{size}</Button>
          <Button.GroupSection size={size}>2 of 8</Button.GroupSection>
        </Button.Group>
      ))}
    </>,
  );
  const check = () => {
    for (const value of document.querySelectorAll(".aq-group-value"))
      expect.soft(sides(value), value.parentElement!.textContent).toEqual(sides(value.previousElementSibling!));
  };
  check();
  applyMedia(/pointer: coarse/, "");
  check();
});

test("a label of one letter does not make a sliver", async () => {
  await render(
    <>
      {[...sizes, ...compact].map((size) => (
        <Button key={size} size={size} aria-label={size}>
          I
        </Button>
      ))}
    </>,
  );
  for (const size of [...sizes, ...compact]) {
    const { width, height } = box(button(size));
    expect.soft(width, size).toBeGreaterThanOrEqual(height);
  }
  applyMedia(/pointer: coarse/, "");
  for (const size of [...sizes, ...compact]) {
    const { width, height } = box(button(size));
    expect.soft(Math.min(width, height), size).toBeGreaterThanOrEqual(44);
    expect.soft(sides(button(size))[0], size).toBeGreaterThanOrEqual(12);
  }
});

test("the smallest fields and icon buttons are as high as the smallest button", async () => {
  await render(
    <>
      <TextInput size="xs" aria-label="Station" />
      <Select size="xs" aria-label="Pier" data={["Pier"]} defaultValue="Pier" />
      <MultiSelect size="xs" aria-label="Piers" data={["Pier"]} defaultValue={["Pier"]} />
      <ActionIcon size="input-xs" aria-label="Add">
        {mark}
      </ActionIcon>
      <Button size="xs">Save</Button>
    </>,
  );
  const heights = Array.from(
    document.querySelectorAll(".aq-input, .aq-action, .aq-button"),
    (item) => box(item).height,
  );
  expect(heights).toEqual([28, 28, 28, 28, 28]);
});
