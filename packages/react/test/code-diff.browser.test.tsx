import type { ReactNode } from "react";
import { expect, test, vi } from "vitest";
import { commands, page, userEvent } from "vitest/browser";

import "../src/code/styles.css";
import { CodeBlock, DiffViewer } from "../src/code/index.js";
import { failures, schemes, token } from "./contrast.js";
import { render } from "./render.js";

const long = "x".repeat(400);
const patch = `--- a/schema.sql
+++ b/schema.sql
@@ -1,4 +1,4 @@
 CREATE TABLE tide;
-DROP INDEX tide_idx;
+CREATE INDEX tide_idx;
 ${long}
 COMMIT;
@@ -998,3 +999,2 @@
 one
-two
 three
`;
const rows = () => Array.from(document.querySelectorAll<HTMLElement>(".aq-line"));
const row = (text: string) => rows().find((line) => line.lastElementChild!.textContent!.startsWith(text))!;
const numbers = () => rows().map((line) => line.querySelector(".aq-ln")!.textContent);
const frame = (width: number, content: ReactNode) => <div style={{ width }}>{content}</div>;

for (const appearance of schemes)
  for (const wrap of [false, true])
    test(`${appearance} changed rows are filled from edge to edge ${wrap ? "wrapped" : "unwrapped"}`, async () => {
      await render(frame(320, <DiffViewer source={patch} wrap={wrap} lineNumbers filename="schema.sql" />), {
        appearance,
      });
      const region = document.querySelector(".aq-scroll-region")!;
      const added = row("+CREATE");
      const removed = row("-DROP");
      expect(getComputedStyle(added).backgroundColor).toBe(token("--aq-success-bg"));
      expect(getComputedStyle(removed).backgroundColor).toBe(token("--aq-danger-bg"));
      expect(getComputedStyle(row("@@ -1")).backgroundColor).toBe("rgba(0, 0, 0, 0)");
      expect(getComputedStyle(row(" CREATE")).backgroundColor).toBe("rgba(0, 0, 0, 0)");
      const edge = region.getBoundingClientRect();
      const fill = added.getBoundingClientRect();
      expect(fill.left).toBeCloseTo(edge.left, 0);
      expect(fill.width).toBeCloseTo(region.scrollWidth, 0);
      expect(region.scrollWidth > region.clientWidth).toBe(!wrap);
      // The bar lies inside the row, so the region cannot clip it.
      expect(getComputedStyle(added).boxShadow).toMatch(/^rgb\([\d, ]+\) 3px 0px 0px 0px inset$/);
      expect(getComputedStyle(added).boxShadow).toContain(token("--aq-success"));
      for (const line of rows()) line.lastElementChild!.firstElementChild!.setAttribute("data-case", "text");
      expect(failures(".aq-line [data-syntax]")).toEqual([]);
      expect(await commands.audit()).toEqual([]);
    });

test("line numbers are those of the old and the new file", async () => {
  await render(<DiffViewer source={patch} lineNumbers />);
  const blank = " ".repeat(4);
  const pair = (before: string, after: string) => before.padStart(4) + "  " + after.padStart(4);
  expect(numbers()).toEqual([
    pair("", ""),
    pair("", ""),
    pair("", ""),
    pair("1", "1"),
    pair("2", ""),
    pair("", "2"),
    pair("3", "3"),
    pair("4", "4"),
    blank + "  " + blank,
    pair("998", "999"),
    pair("999", ""),
    pair("1000", "1000"),
  ]);
  const starts = rows().map((line) => Math.round(line.lastElementChild!.getBoundingClientRect().left * 10));
  expect(new Set(starts).size).toBe(1);
  expect(getComputedStyle(rows()[0]!.querySelector(".aq-ln")!).userSelect || "none").toBe("none");
  expect(rows()[0]!.querySelector(".aq-ln")!.getAttribute("aria-hidden")).toBe("true");
});

test("a fragment without hunks counts both files from the first line", async () => {
  await render(<DiffViewer source={"-depth 61\n+depth 16\n tide\n"} lineNumbers startLine={40} />);
  expect(numbers()).toEqual([" 40     ", "      40", " 41   41"]);
});

test("highlighted lines are those of the new file", async () => {
  await render(<DiffViewer source={patch} highlightLines={[2, 4]} />);
  const marked = rows().filter((line) => line.hasAttribute("data-highlight"));
  expect(marked).toEqual([row("+CREATE"), row(" COMMIT")]);
  // A changed row keeps its fill, and the bar shows the highlight.
  expect(getComputedStyle(marked[0]!).backgroundColor).toBe(token("--aq-success-bg"));
  expect(getComputedStyle(marked[0]!).boxShadow).toContain(token("--aq-accent"));
  expect(getComputedStyle(marked[1]!).backgroundColor).toBe(token("--aq-accent-subtle"));
});

test("a code block aligns its numbers across a thousand", async () => {
  await render(<CodeBlock source={"a\nb\nc\n"} lineNumbers startLine={999} wrap highlightLines={[1000]} />);
  expect(numbers()).toEqual([" 999", "1000", "1001"]);
  const starts = rows().map((line) => Math.round(line.lastElementChild!.getBoundingClientRect().left * 10));
  expect(new Set(starts).size).toBe(1);
  const region = document.querySelector(".aq-scroll-region")!.getBoundingClientRect();
  expect(rows()[1]!.getBoundingClientRect().left).toBeCloseTo(region.left, 0);
});

test("copying a numbered diff returns the patch itself", async () => {
  const write = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
  await render(<DiffViewer source={patch} lineNumbers />);
  await userEvent.click(page.getByRole("button", { name: /^Copy code/ }));
  expect(write).toHaveBeenCalledWith(patch);
});
