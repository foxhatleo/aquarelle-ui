import { expect, onTestFinished, test } from "vitest";
import { commands } from "vitest/browser";

import "../src/chat/styles.css";
import "../src/code/styles.css";
import "../src/data/styles.css";
import "../../prose/src/styles.css";
import { ChatMessage } from "../src/chat/index.js";
import { CodeBlock, CodeTabs } from "../src/code/index.js";
import { DataTable } from "../src/data/index.js";
import { Code, ScrollRegion, Table } from "../src/index.js";
import { render } from "./render.js";

async function print() {
  onTestFinished(() => commands.media("screen"));
  await commands.media("print");
}
const names = "Station Time Temperature Depth Visibility Observer Wind Salinity Notes".split(" ");
const long = "station_id,observed_at,sea_temperature,air_temperature,wind_speed,wind_direction,light_level,notes";
/** How far anything in the scroll region reaches past its own edge. */
const beyond = (container: Element) => {
  const region = container.querySelector(".aq-scroll-region")!;
  const edge = region.getBoundingClientRect().right;
  const parts = [...region.querySelectorAll("td, th, code")].map((node) => node.getBoundingClientRect().right);
  return Math.max(region.scrollWidth - region.clientWidth, Math.ceil(Math.max(...parts) - edge));
};
const samples = {
  "a wide table in an article": (
    <article className="aq-prose">
      <ScrollRegion label="Samples">
        <table style={{ minWidth: "80rem" }}>
          <thead>
            <tr>
              {names.map((name) => (
                <th key={name}>{name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              {names.map((name) => (
                <td key={name} style={{ whiteSpace: "nowrap" }}>
                  {name} 2026-06-12
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </ScrollRegion>
    </article>
  ),
  "a wide DataTable": (
    <DataTable
      caption="Samples"
      columns={names.map((name) => ({ id: name, label: name, value: () => name + " 2026-06-12" }))}
      rows={["a"]}
      getId={(row) => row}
      rowLabel={() => "Select a"}
    />
  ),
  "a long line of inline code": (
    <ScrollRegion label="Fields">
      <Code style={{ whiteSpace: "nowrap" }}>{long + long}</Code>
    </ScrollRegion>
  ),
  "a long line in an article": (
    <article className="aq-prose">
      <ScrollRegion label="Fields">
        <pre>
          <code>{long}</code>
        </pre>
      </ScrollRegion>
    </article>
  ),
  "a code block": <CodeBlock lineNumbers source={long + "\n" + long} />,
};
for (const [name, sample] of Object.entries(samples))
  test(`${name} prints within the page and scrolls again on screen`, async () => {
    const { container } = await render(<div style={{ inlineSize: 600 }}>{sample}</div>);
    const region = container.querySelector(".aq-scroll-region")!;
    const before = beyond(container);
    expect(before).toBeGreaterThan(50);
    await print();
    expect(getComputedStyle(region).overflowX).toBe("visible");
    expect(beyond(container)).toBeLessThanOrEqual(1);
    await commands.media("screen");
    expect(beyond(container)).toBe(before);
    expect(getComputedStyle(region).overflowX).toBe("auto");
  });

for (const [name, style] of Object.entries({ height: { height: 200 }, "maximum height": { maxBlockSize: 200 } }))
  test(`a scroll region with a ${name} prints above what follows it`, async () => {
    const { container } = await render(
      <>
        <ScrollRegion label="Log" style={style}>
          <pre>{Array.from({ length: 60 }, (_, i) => `Reading ${i + 1}`).join("\n")}</pre>
        </ScrollRegion>
        <p>Next visit</p>
      </>,
    );
    const bottom = () => container.querySelector("pre")!.getBoundingClientRect().bottom;
    const next = () => container.querySelector("p")!.getBoundingClientRect().top;
    expect(next()).toBeLessThan(bottom());
    await print();
    expect(next()).toBeGreaterThanOrEqual(bottom());
  });

test("the column headings of a wide table print as whole words", async () => {
  const { container } = await render(<div style={{ inlineSize: 600 }}>{samples["a wide table in an article"]}</div>);
  await print();
  const lines = [...container.querySelectorAll("th")].map((node) => {
    const range = document.createRange();
    range.selectNodeContents(node);
    return range.getClientRects().length;
  });
  expect(lines).toEqual(names.map(() => 1));
});

const identifier = "north_jetty_surface_temperature_probe_0123456789";
const logs = {
  "beside a wordy column": [
    [
      "North Jetty",
      "06:10",
      "14.2",
      "11.8",
      "18 km/h, west",
      "Overcast",
      "Fresh kelp on the steps after the storm",
      "Mara",
    ],
    ["South Bank", "07:05", "14.6", "12.9", "9 km/h, north", "Clear", "Two lapwing nests beside the path", "Mara"],
  ],
  "between long words": [
    [identifier, "06:10", identifier, identifier, "14.2", identifier, identifier, "Mara", identifier],
    [identifier, "07:05", identifier, identifier, "14.6", identifier, identifier, "Mara", identifier],
  ],
};
const heads = ["Station", "Time", "Sea", "Air", "Wind", "Light", "Notes", "By", "Probe"];
/** The words that take more than one line, except where a hyphen or a slash lets them. */
const broken = (container: Element) =>
  [...container.querySelectorAll("th, td")].flatMap((cell) => {
    const text = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT).nextNode()!;
    return [...text.textContent!.matchAll(/\S+/g)]
      .filter(({ 0: word, index }) => {
        const range = document.createRange();
        range.setStart(text, index);
        range.setEnd(text, index + word.length);
        return word !== identifier && new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size > 1;
      })
      .map(([word]) => word);
  });
for (const [name, rows] of Object.entries(logs))
  for (const width of [604, 718])
    test(`short values ${name} print whole in ${width}px`, async () => {
      const { container } = await render(
        <div style={{ inlineSize: width }}>
          <ScrollRegion label="Readings">
            <Table>
              <thead>
                <tr>
                  {rows[0]!.map((_, index) => (
                    <th key={heads[index]}>{heads[index]}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row[1]}>
                    {row.map((value, index) => (
                      <td key={heads[index]}>{value}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </Table>
          </ScrollRegion>
        </div>,
      );
      await print();
      expect(broken(container).filter((word) => width > 700 || word.length < 6)).toEqual([]);
      expect(beyond(container)).toBeLessThanOrEqual(1);
      // What makes room for them must not move the text.
      const cell = container.querySelector("td")!;
      const range = document.createRange();
      range.selectNodeContents(cell);
      const { paddingInlineStart } = getComputedStyle(cell);
      expect(range.getClientRects()[0]!.left - cell.getBoundingClientRect().left).toBeCloseTo(
        parseFloat(paddingInlineStart),
        0,
      );
    });

test("a table with more columns than a page holds comfortably still prints within it", async () => {
  const cells = Array.from({ length: 16 }, (_, index) => (index % 2 ? identifier : "06:10"));
  const { container } = await render(
    <div style={{ inlineSize: 718 }}>
      <ScrollRegion label="Readings">
        <Table>
          <thead>
            <tr>
              {cells.map((_, index) => (
                <th key={index}>{index % 2 ? "Id" : "Time"}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              {cells.map((value, index) => (
                <td key={index}>{value}</td>
              ))}
            </tr>
          </tbody>
        </Table>
      </ScrollRegion>
    </div>,
  );
  await print();
  expect(beyond(container)).toBeLessThanOrEqual(1);
});

test("the checkboxes of a printed table take no more room than they need", async () => {
  // Few enough columns for the table to keep room for its values.
  const { container } = await render(
    <div style={{ inlineSize: 600 }}>
      <DataTable
        caption="Samples"
        columns={names.slice(0, 6).map((name) => ({ id: name, label: name, value: () => name }))}
        rows={["a"]}
        getId={(row) => row}
        rowLabel={() => "Select a"}
      />
    </div>,
  );
  await print();
  expect(container.querySelector("tbody .aq-select-column")!.getBoundingClientRect().width).toBeLessThan(45);
});

test("a table prints in smaller type", async () => {
  const { container } = await render(samples["a wide DataTable"]);
  const size = () => parseFloat(getComputedStyle(container.querySelector("tbody td")!).fontSize);
  const before = size();
  await print();
  expect(size()).toBeLessThan(before);
  // Interface text is small already, so there it does not go below this.
  expect(size()).toBeCloseTo(12.8, 1);
});

test("code in an article wraps when it prints without a scroll region", async () => {
  const { container } = await render(
    <article className="aq-prose">
      <pre>
        <code>{long + long}</code>
      </pre>
    </article>,
  );
  const pre = container.querySelector("pre")!;
  expect(pre.scrollWidth).toBeGreaterThan(pre.clientWidth);
  await print();
  expect(pre.scrollWidth).toBeLessThanOrEqual(pre.clientWidth);
  expect(getComputedStyle(pre).overflowX).toBe("visible");
});

test("a printed code block has no buttons, also in a chat reply", async () => {
  const code = { filename: "a.csv", source: long };
  const { container } = await render(
    <>
      <ChatMessage message={{ id: "a", author: "assistant", parts: [{ type: "code", ...code }] }} />
      <CodeTabs label="Files" files={[code]} />
    </>,
  );
  const shown = () =>
    [...container.querySelectorAll("button:not([role=tab])")].filter((node) => node.checkVisibility());
  expect(shown()).toHaveLength(4);
  await print();
  expect(shown()).toHaveLength(0);
  const [reply, tabs] = [...container.querySelectorAll(".aq-snippet-tools")].map((node) => node.checkVisibility());
  // The bar of the reply still names the file. In tabs the tab does, so nothing is left in the bar.
  expect([reply, tabs]).toEqual([true, false]);
});
