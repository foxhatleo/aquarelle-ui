import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import { PinInput } from "../src/index.js";
import { all } from "./contrast.js";
import { applyMedia } from "./media.js";
import { render } from "./render.js";

const cells = () => all(".aq-input") as HTMLInputElement[];
const sizes = () => cells().map((cell) => [cell.offsetWidth, cell.offsetHeight]);

test("empty cells are empty, and digits are large and of equal width", async () => {
  await render(<PinInput aria-label="Survey code" type="number" />);
  expect(cells()).toHaveLength(4);
  for (const cell of cells()) expect(cell.placeholder).toBe("");
  expect(sizes()).toEqual(cells().map(() => [44, 44]));
  const { fontSize, fontVariantNumeric } = getComputedStyle(cells()[0]!);
  expect([fontSize, fontVariantNumeric]).toEqual(["16px", "tabular-nums"]);
  await userEvent.click(cells()[0]!);
  await userEvent.keyboard("48");
  expect(cells().map(({ value }) => value)).toEqual(["4", "8", "", ""]);
  expect(document.activeElement).toBe(cells()[2]);
});

test("cells are square at every size, also on touch, and a placeholder of its own stays", async () => {
  const { rerender } = await render(<PinInput size="sm" placeholder="0" />);
  expect(cells()[0]!.placeholder).toBe("0");
  expect(sizes()[0]).toEqual([36, 36]);
  await rerender(<PinInput size="lg" />);
  expect(sizes()[0]).toEqual([48, 48]);
  applyMedia(/pointer: coarse/, ":root");
  expect(sizes()[0]).toEqual([48, 48]);
  await rerender(<PinInput size="xs" />);
  expect(sizes()[0]).toEqual([44, 44]);
});

test("a long code stays inside a narrow page", async () => {
  const { container } = await render(
    <div style={{ inlineSize: 280 }}>
      <PinInput length={6} />
    </div>,
  );
  const frame = container.firstElementChild!;
  expect(frame.scrollWidth).toBeLessThanOrEqual(frame.clientWidth);
  expect(sizes()[0]![0]).toBeGreaterThanOrEqual(36);
});

test("six cells stay square on the narrowest phone", async () => {
  await page.viewport(320, 600);
  const { rerender } = await render(
    <div style={{ inlineSize: 288 }}>
      <PinInput length={6} />
    </div>,
  );
  applyMedia(/pointer: coarse/, "");
  expect(sizes()).toEqual(cells().map(() => [44, 44]));
  const gap = () => cells()[1]!.getBoundingClientRect().left - cells()[0]!.getBoundingClientRect().right;
  expect(gap()).toBe(4);
  await rerender(<PinInput />);
  expect(gap()).toBe(12);
});
