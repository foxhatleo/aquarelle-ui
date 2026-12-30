import type { ReactNode } from "react";
import { expect, test } from "vitest";
import { commands, page, userEvent } from "vitest/browser";

import "../src/data/styles.css";
import { DataTable, type Column } from "../src/data/index.js";
import { Button } from "../src/index.js";
import { render } from "./render.js";

const visits = [
  { id: "NJ", name: "North Jetty", visit: "2026-03-01", depth: 16 },
  { id: "SM", name: "Salt Marsh", visit: "2026-03-04", depth: 9 },
  { id: "WL", name: "West Lock and the old harbour wall", visit: "2026-11-24", depth: -1250.5 },
];
type Visit = (typeof visits)[number];
const name: Column<Visit> = { id: "name", label: "Station", value: (v) => v.name };
const visit: Column<Visit> = { id: "visit", label: "Last visit", value: (v) => v.visit };
const depth: Column<Visit> = { id: "depth", label: "Depth", value: (v) => v.depth };
const table = (columns: Column<Visit>[], rest: { pageSize?: number; page?: number } = {}) => (
  <DataTable
    caption="Visits"
    rows={visits}
    getId={(v) => v.id}
    columns={columns}
    pageSize={rest.pageSize ?? 10}
    query={{ search: "", page: rest.page ?? 1, sort: null }}
  />
);
/** The box around the text itself, or around some of its characters. */
function textBox(cell: Element, start = 0, end?: number) {
  const text = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT).nextNode()!;
  const range = document.createRange();
  range.setStart(text, start);
  range.setEnd(text, end ?? text.textContent!.length);
  return range.getBoundingClientRect();
}
const column = (container: HTMLElement, index: number) =>
  Array.from(container.querySelectorAll("tr"), (row) => row.children[index]!);

for (const direction of ["ltr", "rtl"] as const) {
  test(`figures and their header line up on the right in ${direction}`, async () => {
    await page.viewport(1000, 800);
    const { container } = await render(table([name, { ...depth, align: "end" }]), { direction });
    // Digits run from left to right in both, so the ones of the same value meet on the right.
    const edges = column(container, 1).map((cell) => Math.round(textBox(cell).right));
    expect(new Set(edges).size, String(edges)).toBe(1);
    expect(column(container, 1)[0]!.getBoundingClientRect().right - edges[0]!).toBeLessThan(16);
    for (const cell of column(container, 0)) expect(getComputedStyle(cell).textAlign).toBe("start");
  });

  test(`a negative number keeps its sign in front in ${direction}`, async () => {
    const { container } = await render(table([name, depth]), { direction });
    const cell = column(container, 1).at(-1)!;
    expect(cell.textContent).toBe("-1250.5");
    expect(textBox(cell, 0, 1).left).toBeLessThan(textBox(cell, 1, 2).left);
  });
}

const format = (locale: string, options: Intl.NumberFormatOptions = {}) => {
  const { format: write } = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, ...options });
  return (value: number) => <bdi>{write(value)}</bdi>;
};
const amounts = { positive: [1.4, 12.5, 104.2], signed: [1.4, -4.6, -12.5, 104.2] };
const scripts: Record<string, [(value: number) => ReactNode, number[]]> = {
  "Latin digits": [format("ar"), amounts.signed],
  "Latin digits and a Latin unit": [(value) => <bdi>{value} cm</bdi>, amounts.signed],
  "Latin digits and an Arabic unit": [
    (value) => (
      <bdi>
        <bdi>{value}</bdi> سم
      </bdi>
    ),
    amounts.signed,
  ],
  "Persian digits": [format("fa"), amounts.signed],
  // Arabic writes the sign of these digits on their right, where it takes space of its own.
  "Arabic digits": [format("ar-EG"), amounts.positive],
  "Arabic digits and a unit": [format("ar-EG", { style: "unit", unit: "meter" }), amounts.positive],
  "Arabic digits and a percent sign": [(value) => format("ar-EG", { style: "percent" })(value / 100), amounts.positive],
};
for (const [script, [show, values]] of Object.entries(scripts))
  test(`the decimal separators of ${script} line up in a right-to-left table`, async () => {
    const { container } = await render(
      <DataTable
        caption="Depths"
        rows={values}
        getId={String}
        columns={[
          { id: "station", label: "المحطة", value: String },
          { id: "depth", label: "العمق", value: (value) => value, render: show, align: "end" },
        ]}
      />,
      { direction: "rtl" },
    );
    const places = column(container, 1)
      .slice(1)
      .map((cell) => {
        const text = Array.from(cell.querySelectorAll("bdi")).at(-1)!.firstChild!;
        const at = text.textContent!.search(/[.٫]/);
        const range = document.createRange();
        range.setStart(text, at);
        range.setEnd(text, at + 1);
        return range.getBoundingClientRect().left;
      });
    expect(places).toHaveLength(values.length);
    expect(Math.max(...places) - Math.min(...places), String(places)).toBeLessThan(0.5);
  });

test("the first column names each row unless another one does", async () => {
  const { container, rerender } = await render(table([name, depth]));
  await expect.element(page.getByRole("rowheader", { name: "Salt Marsh" })).toHaveAttribute("scope", "row");
  await expect.element(page.getByRole("cell", { name: "16" })).toBeVisible();
  const [header, cell] = Array.from(container.querySelectorAll("tbody tr:first-child > *"), (el) =>
    getComputedStyle(el),
  );
  for (const property of ["fontWeight", "fontSize", "backgroundColor", "color"] as const)
    expect(header![property], property).toBe(cell![property]);
  expect(await commands.audit()).toEqual([]);
  await rerender(table([visit, { ...name, rowHeader: true }]));
  await expect.element(page.getByRole("rowheader", { name: "Salt Marsh" })).toBeVisible();
  await expect.element(page.getByRole("cell", { name: "2026-03-01" })).toBeVisible();
  await rerender(table([{ ...visit, rowHeader: false }, name]));
  await expect.element(page.getByRole("cell", { name: "Salt Marsh" })).toBeVisible();
  await expect.element(page.getByRole("rowheader")).not.toBeInTheDocument();
});

test("a value that must stay whole keeps to one line", async () => {
  await page.viewport(320, 800);
  // Firefox never breaks a date after its hyphens.
  const spaced = { ...visit, value: (v: Visit) => v.visit.replaceAll("-", " "), width: "3rem" };
  const others = ["Water", "Tide", "Weather"].map((label) => ({ ...name, id: label, label }));
  const lines = (container: HTMLElement) =>
    column(container, 1).map((cell) =>
      Math.round(textBox(cell).height / parseFloat(getComputedStyle(cell).lineHeight)),
    );
  const { container, rerender } = await render(table([name, spaced, ...others]));
  expect(Math.max(...lines(container))).toBeGreaterThan(1);
  await rerender(table([name, { ...spaced, nowrap: true }, ...others]));
  expect(lines(container)).toEqual([1, 1, 1, 1]);
});

test("a column with a width keeps its place on every page", async () => {
  await page.viewport(1000, 800);
  const show = (at: number, width?: string) =>
    table([name, { ...depth, ...(width && { width }) }], { pageSize: 2, page: at });
  const left = (container: HTMLElement) => container.querySelectorAll("th")[1]!.getBoundingClientRect().left;
  const { container, rerender } = await render(show(1));
  const loose = left(container);
  await rerender(show(2));
  // Without one the browser shares the space by content.
  expect(left(container)).not.toBe(loose);
  await rerender(show(1, "5.5rem"));
  const fixed = left(container);
  expect(container.querySelectorAll("th")[1]!.getBoundingClientRect().width).toBeCloseTo(88, 0);
  await rerender(show(2, "5.5rem"));
  expect(left(container)).toBeCloseTo(fixed, 0);
});

test("a button in the column that names the rows keeps its own style", async () => {
  const { container } = await render(
    <>
      <Button>Open</Button>
      {table([{ ...name, render: () => <Button>Open</Button> }, depth])}
    </>,
  );
  // Keep the pointer of an earlier test off both buttons.
  await userEvent.hover(page.getByRole("searchbox"));
  const [outside, inside] = Array.from(container.querySelectorAll("button"), (button) => getComputedStyle(button));
  for (const property of ["backgroundColor", "color", "paddingInlineStart", "minHeight", "fontWeight"] as const)
    expect(inside![property], property).toBe(outside![property]);
});
