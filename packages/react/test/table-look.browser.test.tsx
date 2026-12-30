import { beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import "../src/data/styles.css";
import { DataTable } from "../src/data/index.js";
import { Table } from "../src/index.js";
import { schemes, token } from "./contrast.js";
import { render } from "./render.js";

const rows = [
  { id: "a", name: "North Jetty", depth: 16 },
  { id: "b", name: "East Pier", depth: 9 },
];
const columns = [
  { id: "name", label: "Station", value: (row: (typeof rows)[number]) => row.name, sortable: true },
  { id: "depth", label: "Depth", value: (row: (typeof rows)[number]) => row.depth },
];
const data = (
  <DataTable
    caption="Station depths"
    className="records"
    rows={rows}
    columns={columns}
    getId={(row) => row.id}
    rowLabel={(row) => "Select " + row.name}
    defaultSelection={["b"]}
  />
);
const plain = (
  <Table className="plain" data={{ caption: "Station depths", head: ["Site", "Depth"], body: [["Pier", "9 m"]] }} />
);
const style = (selector: string) => getComputedStyle(document.querySelector(selector)!);

beforeEach(() => page.viewport(900, 700));

for (const appearance of schemes) {
  test(`Table and DataTable share their text, headers, rules and title in ${appearance}`, async () => {
    await render(
      <>
        {plain}
        {data}
      </>,
      { appearance },
    );
    const look = (root: string, caption: string, line: string) => {
      const [cell, head, title, rule] = [
        style(`${root} tbody td:last-child`),
        style(`${root} thead th:last-child`),
        style(caption),
        style(line),
      ];
      return {
        cell: [cell.fontSize, cell.lineHeight, cell.color, cell.paddingInlineStart, cell.paddingInlineEnd],
        head: [head.fontSize, head.fontWeight, head.paddingInlineStart, head.textAlign],
        fill: style(`${root} thead`).backgroundColor,
        title: [title.fontSize, title.fontWeight, title.color, title.textAlign],
        rule: [rule.borderBottomWidth, rule.borderBottomStyle, rule.borderBottomColor],
      };
    };
    const compact = look(".plain", ".plain caption", ".plain thead tr");
    expect(look(".records table", ".records .aq-table-caption", ".records thead th")).toEqual(compact);
    expect(compact.head).toEqual(["14px", "600", "12px", "start"]);
    expect(compact.fill).toBe(token("--aq-surface"));
    expect(compact.title).toEqual(["14px", "600", token("--aq-text"), "start"]);
  });

  test(`a row under the pointer takes the shared fill and a chosen one keeps its own in ${appearance}`, async () => {
    await render(data, { appearance });
    const [free, chosen] = Array.from(document.querySelectorAll("tbody tr"));
    const fill = (row: Element) => getComputedStyle(row).backgroundColor;
    const selected = token("--aq-accent-subtle");
    expect(fill(chosen!)).toBe(selected);
    await userEvent.hover(free!);
    expect(fill(free!)).toBe(token("--aq-surface-hover"));
    expect(getComputedStyle(free!).boxShadow).toBe("none");
    await userEvent.hover(chosen!);
    expect(fill(chosen!)).toBe(selected);
    expect(fill(free!)).not.toBe(token("--aq-surface-hover"));
  });
}

test("a loading row does not answer the pointer", async () => {
  await render(<DataTable caption="Depths" rows={[]} pending columns={columns} getId={(row) => row.id} />);
  const row = document.querySelector("tbody tr[aria-hidden]")!;
  await userEvent.hover(row);
  expect(row.matches(":hover")).toBe(true);
  expect(getComputedStyle(row).backgroundColor).toBe("rgba(0, 0, 0, 0)");
});

test("a Table is the compact one, and checkboxes add no height to a DataTable", async () => {
  await render(
    <>
      {plain}
      {data}
      <DataTable caption="Depths" className="free" rows={rows} columns={columns} getId={(row) => row.id} />
    </>,
  );
  const height = (root: string) => document.querySelector(root + " tbody tr")!.getBoundingClientRect().height;
  expect([".plain", ".records", ".free"].map(height).map(Math.round)).toEqual([38, 46, 46]);
});

test("a caption sits above its table until the table says otherwise", async () => {
  await render(
    <>
      {plain}
      <Table captionSide="bottom" verticalSpacing={2} data={{ caption: "Below", body: [["Pier"]] }} className="own" />
    </>,
  );
  const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
  expect(box(".plain caption").bottom).toBeLessThanOrEqual(box(".plain thead").top);
  expect(box(".own caption").top).toBeGreaterThanOrEqual(box(".own tbody").bottom);
  expect(style(".own td").paddingTop).toBe("2px");
});

test("a header that sticks covers the rows below it, and one row of it can have its own color", async () => {
  await render(
    <>
      <Table stickyHeader className="sticky" data={{ head: ["Site"], body: [["Pier"]] }} />
      <Table>
        <Table.Thead className="own-head" style={{ background: "var(--aq-accent-subtle)" }}>
          <Table.Tr>
            <Table.Th className="own-cell">Site</Table.Th>
          </Table.Tr>
        </Table.Thead>
      </Table>
    </>,
  );
  expect(style(".sticky th").backgroundColor).toBe(token("--aq-surface"));
  expect(style(".own-head").backgroundColor).toBe(token("--aq-accent-subtle"));
  expect(style(".own-cell").backgroundColor).toBe("rgba(0, 0, 0, 0)");
});
