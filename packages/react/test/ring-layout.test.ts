import { expect, test } from "vitest";

import { arcs } from "../src/state/ring-layout.js";

const cap = 5;
const gap = 1;
const round = (value: number) => Math.round(value * 100) / 100;
const layout = (...values: number[]) =>
  arcs(values, cap, gap).map(({ start, length }) => [round(start), round(length)]);

test("a single share has its own length, down to a dot", () => {
  expect(layout(62)).toEqual([[0, 62]]);
  expect(layout(1)).toEqual([[0, 5]]);
});

test("only a full ring closes", () => {
  expect(layout(0)).toEqual([[0, 0]]);
  expect(layout(99.9)).toEqual([[0, 99]]);
  expect(layout(100)).toEqual([[0, 100]]);
  expect(layout(130)).toEqual([[0, 100]]);
  expect(layout(100, 0)).toEqual([
    [0, 100],
    [100, 0],
  ]);
});

test("sections keep one gap between them and end where their sum does", () => {
  const sections = layout(40, 25, 15);
  expect(sections[1]![0]! - sections[0]![1]!).toBeCloseTo(gap, 1);
  expect(sections[2]![0]! + sections[2]![1]!).toBeCloseTo(80, 1);
  // A full ring needs the last gap too.
  const [first, second] = layout(50, 50);
  expect([first![1], second![1]]).toEqual([49, 49]);
});

test("empty sections take no space", () => {
  expect(layout(0, 40, 0, 20).filter(([, length]) => length === 0)).toHaveLength(2);
  expect(layout(0, 40)[1]).toEqual([0, 40]);
});

for (const values of [[97, 1, 2], [0.1, 99.8, 0.1], [1, 1, 1], [99, 1], Array.from({ length: 12 }, () => 8)])
  test(`${values.join(", ")} fit without touching`, () => {
    const sections = arcs(values, cap, gap);
    for (const [i, { start, length }] of sections.entries()) {
      expect(length).toBeGreaterThanOrEqual(cap - 1e-9);
      const next = sections[i + 1]?.start ?? 100;
      expect(next - start - length).toBeGreaterThanOrEqual(gap - 1e-9);
    }
  });

test("a ring too small for its sections shares them out evenly", () => {
  const sections = arcs([30, 30, 20, 10, 10, 0], 20, 2);
  expect(sections.map(({ start }) => round(start))).toEqual([0, 20, 40, 60, 80, 100]);
  const crowded = arcs([20, 20, 20, 20, 10, 10], 20, 2);
  expect(crowded.at(-1)!.start + crowded.at(-1)!.length).toBeCloseTo(100);
});
