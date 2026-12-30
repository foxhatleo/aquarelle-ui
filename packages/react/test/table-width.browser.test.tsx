import type { ReactNode } from "react";
import { expect, test } from "vitest";
import { page } from "vitest/browser";

import "../src/data/styles.css";
import "../src/workspace/styles.css";
import { DataTable } from "../src/data/index.js";
import { AppShell, SplitView } from "../src/workspace/index.js";
import { render } from "./render.js";

const rows = [
  { id: "ACC-1040", station: "北桟橋観測所", place: "東京湾北部海域", visit: "2026-03-01", note: "水位異常" },
];
const headers = ["記録", "観測所", "海域", "観測日", "備考"];
const table = (
  <DataTable<(typeof rows)[number]>
    caption="観測記録"
    rows={rows}
    getId={(row) => row.id}
    rowLabel={(row) => row.station + "を選択"}
    columns={(["id", "station", "place", "visit", "note"] as const).map((id, index) => ({
      id,
      label: headers[index]!,
      value: (row) => row[id],
    }))}
  />
);
const places: Record<string, ReactNode> = {
  "on a page": table,
  "in AppShell": <AppShell sidebar="Records">{table}</AppShell>,
  "in SplitView": (
    <SplitView label="Table width" primary={table}>
      Details
    </SplitView>
  ),
};

/** The most characters on any line of a cell. One means that the text is stacked. */
function longestLine(cell: Element) {
  const text = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT).nextNode()!;
  const lines = new Map<number, number>();
  for (let index = 0; index < text.textContent!.length; index++) {
    const range = document.createRange();
    range.setStart(text, index);
    range.setEnd(text, index + 1);
    const top = Math.round(range.getBoundingClientRect().top);
    lines.set(top, (lines.get(top) ?? 0) + 1);
  }
  return Math.max(...lines.values());
}

for (const [place, content] of Object.entries(places))
  for (const direction of ["ltr", "rtl"] as const)
    test(`a wide table scrolls ${place} in ${direction} rather than stacking characters`, async () => {
      await page.viewport(375, 800);
      const { container } = await render(content, { direction });
      const region = container.querySelector(".aq-scroll-region")!;
      const heads = Array.from(region.querySelectorAll("thead th"), (cell) => cell.getBoundingClientRect().width);
      expect(heads[0]).toBeLessThan(60);
      for (const width of heads.slice(1)) expect(width).toBeGreaterThanOrEqual(95.9);
      expect(region.scrollWidth).toBeGreaterThan(region.clientWidth);
      expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(375);
      const cells = Array.from(region.querySelectorAll("tbody tr > *")).slice(1);
      for (const cell of cells) expect(longestLine(cell)).toBeGreaterThanOrEqual(4);
    });
