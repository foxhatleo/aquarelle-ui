import { afterEach, expect, test, vi } from "vitest";

import "../src/code/styles.css";
import { CodeBlock } from "../src/code/index.js";
import { hold } from "./hold.js";
import { render } from "./render.js";

const source = `/** The depth of a station. */
export async function read<T extends Row>(id: string): Promise<T | null> {
  const row = await load(\`/stations/\${id}\`);
\treturn row ?? null; // ${"far below the pier ".repeat(8)}
}
`;
const code = () => document.querySelector(".aq-snippet code")!;
const all = (selector: string) => Array.from(document.querySelectorAll<HTMLElement>(selector));
const words = (tone: string) => all(`[data-syntax="${tone}"]`).map((node) => node.textContent);
afterEach(() => vi.restoreAllMocks());

/** Where every character stands, and the size of the parts around them. */
function geometry() {
  const boxes = all(".aq-snippet, .aq-scroll-region, .aq-snippet pre, .aq-snippet code, .aq-line, .aq-ln");
  const walker = document.createTreeWalker(code(), NodeFilter.SHOW_TEXT);
  const places: number[][] = [];
  while (walker.nextNode()) {
    const text = walker.currentNode as Text;
    if (text.parentElement!.closest(".aq-ln")) continue;
    for (let i = 0; i < text.length; i++) {
      const range = document.createRange();
      range.setStart(text, i);
      range.setEnd(text, i + 1);
      const { left, top } = range.getBoundingClientRect();
      // A line break has no place that a reader can see.
      if (text.data[i] !== "\n") places.push([left, top]);
    }
  }
  return { boxes: boxes.map((box) => box.getBoundingClientRect().toJSON()), places };
}
/** The largest distance that a box and a character moved, in pixels. */
function moved(before: ReturnType<typeof geometry>, after: ReturnType<typeof geometry>) {
  expect(after.boxes.length).toBe(before.boxes.length);
  expect(after.places.length).toBe(before.places.length);
  const sides = ["x", "y", "width", "height"];
  const boxes = after.boxes.flatMap((box, i) => sides.map((side) => Math.abs(box[side] - before.boxes[i]![side])));
  const places = after.places.flatMap((place, i) => place.map((value, j) => Math.abs(value - before.places[i]![j]!)));
  return { boxes: Math.max(...boxes), places: Math.max(...places) };
}
// A language stays loaded, so each case needs one of its own to see the code before its colors.
const cases = [
  { name: "plain", language: "typescript", props: {} },
  { name: "wrapped", language: "tsx", props: { wrap: true } },
  { name: "numbered", language: "javascript", props: { lineNumbers: true, highlightLines: [2] } },
  { name: "numbered and wrapped", language: "java", props: { lineNumbers: true, wrap: true } },
] as const;
for (const { name, language, props } of cases)
  test(`nothing moves when the colors of ${name} code arrive`, async () => {
    const { release } = hold(language);
    await render(
      <div style={{ width: 340 }}>
        <CodeBlock source={source} language={language} {...props} />
      </div>,
    );
    await document.fonts.ready;
    expect(words("plain").join("\n")).toBe(source.slice(0, -1));
    const before = geometry();
    release();
    await expect.poll(() => words("keyword").length, { timeout: 5000 }).toBeGreaterThan(0);
    const keyword = all('[data-syntax="keyword"]')[0]!;
    expect(Number(getComputedStyle(keyword).fontWeight)).toBeGreaterThan(500);
    const { boxes, places } = moved(before, geometry());
    // Chromium rounds the width of each piece to 1/64 of a pixel. WebKit gives the place of a character in whole pixels.
    expect(boxes).toBeLessThan(0.3);
    expect(places).toBeLessThanOrEqual(1);
  });

test("rows take the same place as the source of a block without a language", async () => {
  for (const text of [source, "one line", "a\n\n\nb\n\n", "\n"]) {
    const { container, unmount } = await render(
      <>
        <CodeBlock source={text} filename="a.ts" />
        <CodeBlock source={text} filename="a.ts" language="ts" />
      </>,
    );
    const [bare, rows] = Array.from(container.querySelectorAll(".aq-scroll-region"));
    expect(bare!.querySelector(".aq-line")).toBeNull();
    expect(rows!.querySelector(".aq-line")).not.toBeNull();
    const [a, b] = [bare!, rows!].map((region) => region.querySelector("pre")!.getBoundingClientRect());
    expect(b!.height, JSON.stringify(text)).toBeCloseTo(a!.height, 1);
    expect(rows!.scrollWidth).toBeCloseTo(bare!.scrollWidth, 0);
    await unmount();
  }
});
