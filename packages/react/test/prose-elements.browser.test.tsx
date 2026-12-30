import { expect, test } from "vitest";

import "../../prose/src/styles.css";
import { render } from "./render.js";

for (const direction of ["ltr", "rtl"] as const)
  test(`columns of a Markdown table keep their alignment in ${direction}`, async () => {
    const { container } = await render(
      <article className="aq-prose" dir={direction}>
        <table>
          <thead>
            <tr>
              <th>A</th>
              <th align="right">B</th>
              <th align="center">C</th>
              <th style={{ textAlign: "right" }}>D</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>North Jetty</td>
              <td align="right">14.68</td>
              <td align="center">Yes</td>
              <td style={{ textAlign: "right" }}>9.21</td>
            </tr>
            <tr>
              <td>Pier</td>
              <td align="right">8.4</td>
              <td align="center">No</td>
              <td style={{ textAlign: "right" }}>12.5</td>
            </tr>
          </tbody>
        </table>
      </article>,
      { direction },
    );
    // Measure the text itself, because each engine reports the attribute under its own name.
    const side = (cell: Element) => {
      const range = document.createRange();
      range.selectNodeContents(cell);
      const text = range.getBoundingClientRect();
      const box = cell.getBoundingClientRect();
      const [left, right] = [text.left - box.left, box.right - text.right];
      return Math.abs(left - right) < 1 ? "center" : left < right ? "left" : "right";
    };
    const row = [direction === "ltr" ? "left" : "right", "right", "center", "right"];
    expect([...container.querySelectorAll("tr")].map((node) => [...node.children].map(side))).toEqual([row, row, row]);
  });

const box = (node: Element) => node.getBoundingClientRect();
/** Where the first letter of the text begins, measured from the start of the list. */
function textStart(item: Element, words: string) {
  const walker = document.createTreeWalker(item, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const at = walker.currentNode.textContent!.indexOf(words);
    if (at < 0) continue;
    const range = document.createRange();
    range.setStart(walker.currentNode, at);
    range.setEnd(walker.currentNode, at + 1);
    const letter = range.getBoundingClientRect();
    const list = box(item.closest("ul")!);
    return getComputedStyle(item).direction === "rtl" ? list.right - letter.right : letter.left - list.left;
  }
  throw new Error("Missing " + words);
}

test("a definition list separates its entries", async () => {
  const { container } = await render(
    <article className="aq-prose">
      <dl>
        <dt>Datum</dt>
        <dd>The zero of the gauge.</dd>
        <dt>Range</dt>
        <dt>Span</dt>
        <dd>High water minus low water.</dd>
      </dl>
      <dl>
        <div>
          <dt>Datum</dt>
          <dd>The zero of the gauge.</dd>
        </div>
        <div>
          <dt>Range</dt>
          <dd>High water minus low water.</dd>
        </div>
      </dl>
    </article>,
  );
  const gaps = [...container.querySelectorAll("dl")].map((list) =>
    [...list.children].slice(1).map((node, i) => Math.round(box(node).top - box(list.children[i]!).bottom)),
  );
  expect(gaps).toEqual([[0, 12, 0, 0], [12]]);
});

for (const direction of ["ltr", "rtl"] as const)
  test(`checklist text lines up with other lists in ${direction}`, async () => {
    // The markup of GitHub Flavored Markdown, with its space after the box. A blank line between items adds paragraphs.
    const { container } = await render(
      <article className="aq-prose" dir={direction}>
        <ul>
          <li>Wipe the scale</li>
        </ul>
        <ul>
          <li>
            <input type="checkbox" disabled defaultChecked /> Wipe the scale
          </li>
          <li>
            <p>
              <input type="checkbox" disabled /> Wipe the scale
            </p>
          </li>
        </ul>
      </article>,
      { direction },
    );
    const [plain, tight, loose] = container.querySelectorAll("li");
    expect(getComputedStyle(plain!).listStyleType).toBe("disc");
    expect(getComputedStyle(tight!).listStyleType).toBe("none");
    expect(getComputedStyle(loose!).listStyleType).toBe("none");
    const expected = textStart(plain!, "Wipe");
    // The space takes its width from the font.
    for (const item of [tight!, loose!]) {
      expect(Math.abs(textStart(item, "Wipe") - expected)).toBeLessThanOrEqual(3);
      const input = box(item.querySelector("input")!);
      const list = box(item.closest("ul")!);
      expect(input.left).toBeGreaterThanOrEqual(list.left);
      expect(input.right).toBeLessThanOrEqual(list.right);
    }
  });

test("a run of disclosures shares its rules", async () => {
  const { container } = await render(
    <article className="aq-prose">
      <p>Questions</p>
      {["When", "Where", "Who"].map((name) => (
        <details key={name} open={name === "Where"}>
          <summary>{name}</summary>
          <p>Ask the crew.</p>
        </details>
      ))}
      <p>Answers</p>
    </article>,
  );
  const [first, second, third] = [...container.querySelectorAll("details")];
  expect(box(second!).top - box(first!).bottom).toBeCloseTo(0, 1);
  expect(box(third!).top - box(second!).bottom).toBeCloseTo(0, 1);
  const rules = [first!, second!, third!].map((node) => {
    const { borderTopWidth, borderBottomWidth } = getComputedStyle(node);
    return [borderTopWidth, borderBottomWidth];
  });
  expect(rules).toEqual([
    ["1px", "1px"],
    ["0px", "1px"],
    ["0px", "1px"],
  ]);
  // The run keeps the space of a paragraph on its outside.
  const [before, after] = container.querySelectorAll("article > p");
  expect(box(first!).top - box(before!).bottom).toBeCloseTo(16, 0);
  expect(box(after!).top - box(third!).bottom).toBeCloseTo(16, 0);
  const above = box(second!.querySelector("summary")!).top - box(second!).top;
  const below = box(second!).bottom - box(second!.querySelector("p")!).bottom - 1;
  expect(below).toBeCloseTo(above, 0);
});

test("a disclosure keeps its rule clear of the last rule of a table", async () => {
  const { container } = await render(
    <article className="aq-prose">
      <table>
        <tbody>
          <tr>
            <td>Pier</td>
          </tr>
        </tbody>
      </table>
      <details>
        <summary>How we record a sample</summary>
      </details>
    </article>,
  );
  const [table, details] = container.querySelector("article")!.children;
  expect(box(details!).top - box(table!).bottom).toBeCloseTo(32, 0);
});

test("a filename in a heading leaves the line above visible", async () => {
  const { container } = await render(
    <article className="aq-prose">
      <h1>
        Following the gauge in <code>tide.csv</code> and <kbd>Enter</kbd>
      </h1>
      <p>
        Open <code>tide.csv</code> first.
      </p>
    </article>,
  );
  const look = (selector: string) => {
    const { backgroundColor, paddingTop, paddingLeft, fontFamily } = getComputedStyle(
      container.querySelector(selector)!,
    );
    return {
      filled: backgroundColor !== "rgba(0, 0, 0, 0)",
      padded: paddingTop + paddingLeft !== "0px0px",
      fontFamily,
    };
  };
  const inline = look("p code");
  expect(inline).toMatchObject({ filled: true, padded: true });
  expect(look("h1 code")).toEqual({ ...inline, filled: false, padded: false });
  expect(look("h1 kbd")).toMatchObject({ filled: true, padded: true });
});

test("footnote marks keep the lines of a paragraph evenly spaced", async () => {
  const { container } = await render(
    <article className="aq-prose" style={{ inlineSize: 300 }}>
      <p>
        The gauge at the pier reads two centimetres low<sup>1</sup> since the storm in March, and the crew corrects each
        reading by hand<sub>2</sub> until the new staff arrives from the harbour office.
      </p>
    </article>,
  );
  const tops = new Set<number>();
  for (const node of container.querySelector("p")!.childNodes) {
    if (node.nodeType !== Node.TEXT_NODE) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    for (const { top } of range.getClientRects()) tops.add(Math.round(top * 100) / 100);
  }
  const lines = [...tops].toSorted((a, b) => a - b);
  expect(lines.length).toBeGreaterThan(3);
  const steps = lines.slice(1).map((top, i) => top - lines[i]!);
  expect(Math.max(...steps) - Math.min(...steps)).toBeLessThanOrEqual(0.5);
});
