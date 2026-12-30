import { useState } from "react";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import "../src/data/styles.css";
import { DataTable, type Column } from "../src/data/index.js";
import { render } from "./render.js";

const names = (container: HTMLElement) =>
  Array.from(container.querySelectorAll("tbody tr"), (row) => row.children[0]!.textContent);
const search = page.getByRole("searchbox");
const row = (name: string) => ({ name });
const stations: Column<{ name: string }>[] = [{ id: "name", label: "Station", value: (s) => s.name, sortable: true }];
const byName = { search: "", page: 1, sort: { id: "name", direction: "ascending" } } as const;

test("a table can sort in another language and tell accents apart", async () => {
  const shared = {
    caption: "Stations",
    columns: stations,
    rows: ["Ängelholm", "Zuiderzee", "Angel"].map(row),
    getId: (s: { name: string }) => s.name,
    defaultQuery: byName,
  };
  const { container, rerender } = await render(<DataTable {...shared} />, { locale: "de" });
  expect(names(container)).toEqual(["Angel", "Ängelholm", "Zuiderzee"]);
  await rerender(<DataTable {...shared} locale="sv" />, { locale: "de" });
  expect(names(container)).toEqual(["Angel", "Zuiderzee", "Ängelholm"]);
  await search.fill("ang");
  expect(names(container)).toEqual(["Angel", "Ängelholm"]);
  await rerender(<DataTable {...shared} locale="sv" matchAccents />);
  expect(names(container)).toEqual(["Angel"]);
});

test("a missing value leaves its cell empty", async () => {
  const depths = [4, Number.NaN, null].map((depth, id) => ({ id: String(id), depth }));
  const { container } = await render(
    <DataTable
      caption="Depths"
      rows={depths}
      columns={[{ id: "depth", label: "Depth", value: (r) => r.depth }]}
      getId={(r) => r.id}
    />,
  );
  expect(names(container)).toEqual(["4", "", ""]);
});

let reads = 0;
const counted: Column<{ name: string }>[] = [
  {
    id: "name",
    label: "Station",
    value: (s) => {
      reads++;
      return s.name;
    },
  },
];
const many = Array.from({ length: 500 }, (_, index) => row("Station " + index));
function Selection() {
  const [selection, select] = useState<readonly string[]>([]);
  return (
    <DataTable
      caption="Stations"
      rows={many}
      columns={counted}
      pageSize={3}
      getId={(s) => s.name}
      rowLabel={(s) => "Select " + s.name}
      selection={selection}
      onSelectionChange={select}
      // A query read from an address is a new object each time.
      query={{ search: "station", page: 1, sort: { id: "name", direction: "descending" } }}
    />
  );
}
test("choosing a row does not search and sort the collection again", async () => {
  await render(<Selection />);
  expect(reads).toBeGreaterThanOrEqual(many.length);
  reads = 0;
  await userEvent.click(page.getByRole("checkbox", { name: "Select Station 499", exact: true }));
  await expect.element(page.getByText("1 selected (2 off this page)").or(page.getByText("1 selected"))).toBeVisible();
  expect(reads).toBeLessThan(50);
});
