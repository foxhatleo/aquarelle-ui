import { expect, test, vi } from "vitest";
import { commands, page, userEvent } from "vitest/browser";

import "../src/data/styles.css";
import { DataTable, type Column, type TableQuery } from "../src/data/index.js";
import { render } from "./render.js";

const stations = [
  { name: "Salt Marsh", depth: 9 },
  { name: "North Jetty", depth: 16 },
  { name: "West Sound", depth: 12 },
];
type Station = (typeof stations)[number];
const columns: Column<Station>[] = [
  { id: "name", label: "Station", value: (s) => s.name, sortable: true },
  { id: "note", label: "Depth at the lowest tide of the month", value: (s) => s.depth, width: "7rem" },
  { id: "depth", label: "Depth", value: (s) => s.depth, sortable: true, align: "end", width: "8rem" },
];
const table = (onQueryChange?: (query: TableQuery) => void) => (
  <DataTable
    caption="Survey"
    rows={stations}
    columns={columns}
    getId={(s) => s.name}
    rowLabel={(s) => "Select " + s.name}
    {...(onQueryChange && { onQueryChange })}
  />
);
const header = (name: string) => page.getByRole("columnheader", { name, exact: true });
const button = (name: string) => page.getByRole("button", { name, exact: true });
const depths = (container: HTMLElement) =>
  Array.from(container.querySelectorAll("tbody tr"), (row) => Number(row.lastElementChild!.textContent));

test("a third activation brings back the original order", async () => {
  const onQueryChange = vi.fn<(query: TableQuery) => void>();
  const { container } = await render(table(onQueryChange));
  const label = () => {
    const range = document.createRange();
    range.selectNodeContents(document.createTreeWalker(button("Depth").element(), NodeFilter.SHOW_TEXT).nextNode()!);
    return range.getBoundingClientRect().left;
  };
  const place = label();
  button("Depth").element().focus();
  for (const [direction, order] of [
    ["ascending", [9, 12, 16]],
    ["descending", [16, 12, 9]],
    [null, [9, 16, 12]],
  ] as const) {
    await userEvent.keyboard("{Enter}");
    await vi.waitFor(() => expect(header("Depth").element().getAttribute("aria-sort")).toBe(direction));
    expect(depths(container)).toEqual(order);
    expect(onQueryChange.mock.lastCall![0].sort).toEqual(direction && { id: "depth", direction });
    expect(label()).toBe(place);
  }
  await expect.element(button("Depth")).toHaveFocus();
  expect(await commands.audit()).toEqual([]);
  // Another column starts from the beginning.
  await userEvent.keyboard("{Enter}");
  button("Station").element().focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(header("Station")).toHaveAttribute("aria-sort", "ascending");
  await expect.element(header("Depth")).not.toHaveAttribute("aria-sort");
});

for (const direction of ["ltr", "rtl"] as const)
  test(`every part of a header cell sorts in ${direction}`, async () => {
    await page.viewport(1000, 800);
    await render(table(), { direction });
    for (const name of ["Station", "Depth"]) {
      const { left, top, right, bottom, width, height } = header(name).element().getBoundingClientRect();
      // The header beside it takes several lines.
      expect(height).toBeGreaterThan(70);
      for (const [x, y] of [
        [left + 2, top + 2],
        [right - 2, top + 2],
        [left + 2, bottom - 3],
        [right - 2, bottom - 3],
      ] as const)
        expect(document.elementFromPoint(x, y)?.closest("button")).toBe(button(name).element());
      const start = direction === "ltr" ? 3 : width - 3;
      await userEvent.click(header(name), { position: { x: name === "Depth" ? start : width - start, y: height - 4 } });
      await expect.element(header(name)).toHaveAttribute("aria-sort", "ascending");
    }
  });

test("a header that sorts reacts to the pointer and shows its focus in the whole cell", async () => {
  await render(table());
  const fill = () => getComputedStyle(header("Station").element()).backgroundColor;
  await userEvent.hover(page.getByRole("searchbox"));
  const rest = fill();
  await userEvent.hover(header("Station"), { position: { x: 3, y: 3 } });
  await vi.waitFor(() => expect(fill()).not.toBe(rest));
  await userEvent.hover(page.getByRole("searchbox"));
  await vi.waitFor(() => expect(fill()).toBe(rest));
  const visibly: FocusOptions & { focusVisible: boolean } = { focusVisible: true };
  (button("Station").element() as HTMLElement).focus(visibly);
  const ring = getComputedStyle(button("Station").element(), "::after");
  expect([ring.outlineStyle, ring.outlineWidth, ring.position]).toEqual(["solid", "2px", "absolute"]);
  // Outside the cell, the scrolling region would cut it off.
  expect(parseFloat(ring.outlineOffset)).toBeLessThanOrEqual(-2);
});

for (const direction of ["ltr", "rtl"] as const)
  for (const nested of [undefined, "ltr", "rtl"] as const)
    test(`the label above figures lines up with them in ${direction}${nested ? ` around ${nested}` : ""}`, async () => {
      const { container } = await render(<div dir={nested}>{table()}</div>, { direction });
      const texts = Array.from(container.querySelectorAll("tr > :last-child"), (cell) => {
        const range = document.createRange();
        range.selectNodeContents(document.createTreeWalker(cell, NodeFilter.SHOW_TEXT).nextNode()!);
        return range.getBoundingClientRect();
      });
      const edges = texts.map(({ right }) => Math.round(right));
      expect(new Set(edges).size, String(edges)).toBe(1);
      const icon = container.querySelector("th:last-child svg")!.getBoundingClientRect();
      expect(icon.right).toBeLessThanOrEqual(texts[0]!.left);
    });
