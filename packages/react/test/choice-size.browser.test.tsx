import "../src/data/styles.css";
import { expect, test } from "vitest";
import { page } from "vitest/browser";

import { DataTable } from "../src/data/index.js";
import { Checkbox, Radio, Switch } from "../src/index.js";
import { all, one } from "./contrast.js";
import { applyMedia } from "./media.js";
import { render } from "./render.js";

const kinds = { Checkbox, Radio, Switch };
const box = (element: Element) => element.getBoundingClientRect();
/** What a reader sees of the control. The input of a Switch is hidden below its track. */
const mark = (row: Element) => row.querySelector(".aq-choice, .aq-switch-track")!;
const middle = (element: Element) => box(element).top + box(element).height / 2;

const sizes = [
  { size: undefined, height: 18, text: 14 },
  { size: "xs", height: 16, text: 12 },
  { size: "sm", height: 18, text: 14 },
  { size: "md", height: 20, text: 16 },
  { size: "lg", height: 22, text: 18 },
  { size: "xl", height: 24, text: 20 },
] as const;

for (const [name, Kind] of Object.entries(kinds))
  test(`${name} fits into the line of its words at every size`, async () => {
    await render(
      sizes.map(({ size }) => (
        <Kind key={size ?? "default"} label="Notify reviewers" defaultChecked {...(size && { size })} />
      )),
    );
    for (const [i, row] of all(".aq-choice-row").entries()) {
      const { size, height, text } = sizes[i]!;
      const words = row.querySelector("[class*='-label']:not(.aq-choice-text, [class*='track'])")!;
      const [drawn, line] = [box(mark(row)), box(words)];
      const width = name === "Switch" ? 2 * height - 4 : height;
      expect.soft([drawn.width, drawn.height], size).toEqual([width, height]);
      expect.soft(getComputedStyle(words).fontSize, size).toBe(`${text}px`);
      expect.soft([box(row).height, line.height], size).toEqual([text * 1.5, text * 1.5]);
      // Whole pixels, so that the edge is sharp on a screen of any density.
      expect.soft((drawn.top - box(row).top) % 1, size).toBe(0);
      expect.soft(Math.abs(middle(mark(row)) - middle(words)), size).toBeLessThanOrEqual(0.5);
      // The space belongs to the label, so a click on it counts.
      expect.soft(parseFloat(getComputedStyle(words).paddingInlineStart), size).toBe(8);
      const sign = row.querySelector("svg, .aq-switch-thumb")!;
      expect.soft(middle(sign), size).toBeCloseTo(middle(mark(row)), 1);
    }
  });

for (const [name, Kind] of Object.entries(kinds))
  for (const direction of ["ltr", "rtl"] as const)
    test(`${name} stands beside the first line of long words, a hint and an error in ${direction}`, async () => {
      const label = "Notify every reviewer of the coastal survey when it closes";
      await render(
        <div style={{ inlineSize: 180 }}>
          <Kind label={label} description="Once a day." error="Choose one." />
          <Kind label={label} labelPosition="left" />
        </div>,
        { direction },
      );
      const [row, reversed] = all(".aq-choice-row");
      expect(box(page.getByText(label).first().element()).height).toBeGreaterThan(40);
      expect(box(mark(row!)).top - box(row!).top).toBe(2);
      expect(box(mark(reversed!)).top - box(reversed!).top).toBe(2);
      // The hint and the error start where the words do.
      const start = (text: string) => {
        const range = document.createRange();
        range.selectNodeContents(page.getByText(text).first().element());
        const { left, right } = range.getBoundingClientRect();
        return direction === "ltr" ? left : right;
      };
      const words = direction === "ltr" ? box(mark(row!)).right + 8 : box(mark(row!)).left - 8;
      for (const text of [label, "Once a day.", "Choose one."]) expect.soft(start(text), text).toBeCloseTo(words, 0);
      const gap =
        direction === "ltr"
          ? box(mark(reversed!)).left - box(reversed!.querySelector(".aq-choice-text")!).right
          : box(reversed!.querySelector(".aq-choice-text")!).left - box(mark(reversed!)).right;
      expect(gap).toBeCloseTo(0, 0);
      const last = getComputedStyle(page.getByText(label).last().element());
      expect(last.paddingInlineEnd).toBe("8px");
    });

test("a finger reaches a mark in 44 pixels, and nothing on the page grows", async () => {
  await render(
    <div style={{ padding: 40 }}>
      <Checkbox aria-label="Tide" data-testid="tide" />
    </div>,
  );
  const before = JSON.stringify(box(one("tide")));
  applyMedia(/pointer: coarse/, "");
  expect(JSON.stringify(box(one("tide")))).toBe(before);
  const { left, top } = box(one("tide"));
  for (const [dx, dy] of [
    [0, 21],
    [0, -21],
    [21, 0],
    [-21, 0],
  ] as const)
    expect(document.elementFromPoint(left + 9 + dx, top + 9 + dy), `${dx} ${dy}`).toBe(one("tide"));
});

test("the checkboxes of a DataTable stand level with the text of their rows in a narrow column", async () => {
  await render(
    <DataTable
      caption="Depths"
      rows={[{ id: "a", name: "North Jetty" }]}
      columns={[{ id: "name", label: "Station", value: (row) => row.name }]}
      getId={(row) => row.id}
      rowLabel={(row) => "Select " + row.name}
    />,
  );
  const [select, name] = Array.from(document.querySelectorAll("tbody tr > *"));
  // The box and 12px on both sides.
  expect(box(select!).width).toBeCloseTo(42, 0);
  expect(box(select!.parentElement!).height).toBeCloseTo(46, 0);
  const range = document.createRange();
  range.selectNodeContents(name!);
  const words = range.getBoundingClientRect();
  expect(Math.abs(middle(select!.querySelector("input")!) - words.top - words.height / 2)).toBeLessThanOrEqual(1);
});
