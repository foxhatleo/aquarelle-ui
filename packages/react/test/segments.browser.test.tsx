import { expect, test } from "vitest";
import { page } from "vitest/browser";

import { ScrollRegion, SegmentedControl, Table } from "../src/index.js";
import { render } from "./render.js";

const box = (element: Element) => element.getBoundingClientRect();
const root = () => document.querySelector("[role=radiogroup]")!;
const labels = () => Array.from(root().querySelectorAll("label"));
const rows = () => new Set(labels().map((label) => Math.round(box(label).top))).size;
const filter = ["All records", "Needs review", "Approved", "Archived"];
const german = ["Tageszusammenfassung", "Wochenzusammenfassung", "Monatszusammenfassung"];

function expectEveryOptionVisible() {
  const outer = box(root());
  for (const label of labels()) {
    const inner = box(label);
    expect(inner.left).toBeGreaterThanOrEqual(outer.left);
    expect(inner.right).toBeLessThanOrEqual(outer.right);
    expect(inner.bottom).toBeLessThanOrEqual(outer.bottom);
    expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth);
  }
  expect(document.scrollingElement!.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
}

for (const fullWidth of [false, true])
  for (const [name, width, size, data] of [
    ["four options at 375px", 375, "100%", filter],
    ["three German labels at 320px", 320, "100%", german],
    ["doubled text at 375px", 375, "200%", filter],
    ["a word wider than the control", 320, "100%", ["Kurz", german.join("").toLowerCase()]],
  ] as const)
    test(`${name} fit${fullWidth ? " at full width" : ""}`, async () => {
      await page.viewport(width, 800);
      document.documentElement.style.fontSize = size;
      try {
        await render(
          <div style={{ paddingInline: 16 }}>
            <SegmentedControl aria-label="Filter" data={[...data]} fullWidth={fullWidth} />
          </div>,
        );
        expectEveryOptionVisible();
      } finally {
        document.documentElement.style.fontSize = "";
      }
    });

test("a vertical control stays inside a narrow page", async () => {
  await page.viewport(320, 800);
  await render(<SegmentedControl aria-label="Filter" orientation="vertical" data={["Kurz", german.join(" ")]} />);
  expectEveryOptionVisible();
});

test("options share one row while they fit", async () => {
  await page.viewport(1000, 800);
  await render(<SegmentedControl aria-label="Filter" data={filter} />);
  expect(rows()).toBe(1);
  // No label may wrap while the page has room for it.
  expect(new Set(labels().map((label) => box(label).height)).size).toBe(1);
  expect(box(labels()[0]!).height).toBeLessThan(40);
});

test.each([false, true])(
  "options in a table cell keep one row while the table scrolls (fullWidth: %s)",
  async (fullWidth) => {
    const table = (layout?: "fixed") => (
      <ScrollRegion label="Stations">
        <Table layout={layout}>
          <Table.Tbody>
            <Table.Tr>
              <Table.Td>Northern harbour bridge name</Table.Td>
              <Table.Td>
                <SegmentedControl aria-label="Filter" data={["Day", "Week", "Month"]} fullWidth={fullWidth} />
              </Table.Td>
            </Table.Tr>
          </Table.Tbody>
        </Table>
      </ScrollRegion>
    );
    await page.viewport(375, 800);
    const { rerender } = await render(table());
    expect(rows()).toBe(1);
    expect(document.scrollingElement!.scrollWidth).toBeLessThanOrEqual(375);
    await page.viewport(1000, 800);
    const { width } = box(root());
    if (fullWidth) expect(width).toBeGreaterThan(400);
    else expect(width).toBeLessThan(200);
    // A fixed column cannot grow, so the options wrap inside it.
    await page.viewport(320, 800);
    await rerender(table("fixed"));
    expectEveryOptionVisible();
    expect(box(root()).right).toBeLessThanOrEqual(box(document.querySelectorAll("td")[1]!).right);
  },
);

test("the mark follows a choice to the next row", async () => {
  await page.viewport(375, 800);
  await render(<SegmentedControl aria-label="Filter" data={filter} />);
  expect(rows()).toBeGreaterThan(1);
  await page.getByText("Archived").click();
  await expect
    .poll(() => {
      const mark = box(root().querySelector("span")!);
      const target = box(labels()[3]!);
      return [
        mark.top - target.top,
        mark.left - target.left,
        mark.width - target.width,
        mark.height - target.height,
      ].map(Math.round);
    })
    .toEqual([0, 0, 0, 0]);
});
