import { expect, test } from "vitest";

import { oversized } from "../scripts/source-size.mjs";

/** Lines of code that add up to `count` with the first and the last. */
const block = (count: number, first: string, last: string) => [first, ...Array(count - 2).fill("  void 0;"), last];
const check = (file: string, lines: string[], exceptions = {}) =>
  oversized({ [file]: lines.join("\n") + "\n" }, exceptions);

test("a function may have 80 lines, and its comment does not count", () => {
  const comment = ["/**", " * Says what it does.", " */"];
  expect(check("a.ts", [...comment, ...block(80, "export function load() {", "}")])).toEqual([]);
  expect(check("a.ts", [...comment, ...block(81, "export function load() {", "}")])).toEqual([
    "a.ts:4 The function load has 81 lines, and 80 are allowed.",
  ]);
});

test("every kind of function is measured, inside others too", () => {
  const found = (first: string, last: string) => check("a.ts", block(81, first, last));
  expect(found("const load = async () => {", "};")).toEqual([expect.stringContaining("The function load has")]);
  expect(found("const load = cached((id: string) => {", "});")).toEqual([expect.stringContaining("The function load")]);
  expect(found("const api = { load: () => {", "} };")).toEqual([expect.stringContaining("The function load has")]);
  expect(found("const api = { load() {", "} };")).toEqual([expect.stringContaining("The function load has")]);
  expect(found("class Queue { load() {", "} }")).toEqual([expect.stringContaining("The function load has")]);
  expect(found('test("loads", () => {', "});")).toEqual([expect.stringContaining("A function without a name has")]);
  const nested = ["function Outer() {", ...block(81, "function load() {", "}"), "}"];
  expect(check("a.tsx", nested)).toEqual([expect.stringContaining("a.tsx:2 The function load has 81 lines")]);
});

test("a component may have 250 lines, also inside a call that wraps it", () => {
  for (const [first, last] of [
    ["export function Panel() {", "}"],
    ["export const Panel = () => {", "};"],
    ["export const Panel = memo(forwardRef((props, ref) => {", "}));"],
  ] as const) {
    expect(check("panel.tsx", block(250, first, last))).toEqual([]);
    expect(check("panel.tsx", block(251, first, last))).toEqual([
      "panel.tsx:1 The component Panel has 251 lines, and 250 are allowed.",
    ]);
  }
  // Only a file with JSX has components. A hook or a callback in one is a function.
  expect(check("panel.ts", block(81, "export function Panel() {", "}"))).toHaveLength(1);
  expect(check("panel.tsx", block(81, "export function usePanel() {", "}"))).toHaveLength(1);
  const callback = ["function Panel() {", ...block(81, "  useEffect(() => {", "  });"), "}"];
  expect(check("panel.tsx", callback)).toEqual([
    "panel.tsx:2 A function without a name has 81 lines, and 80 are allowed.",
  ]);
});

test("a file of code or styles may have 500 lines", () => {
  for (const file of ["a.ts", "a.mjs", "a.css"]) {
    expect(check(file, Array(500).fill(""))).toEqual([]);
    expect(check(file, [...Array(500).fill(""), "/* */"])).toEqual([`${file} has 501 lines, and 500 are allowed.`]);
  }
});

test("an exception raises one limit, and has to go once it is not needed", () => {
  const exceptions = { "a.ts load": { limit: 90, reason: "Its steps share one state." } };
  const load = (count: number) => check("a.ts", block(count, "function load() {", "}"), exceptions);
  expect(load(90)).toEqual([]);
  expect(load(91)).toEqual(["a.ts:1 The function load has 91 lines, and 90 are allowed."]);
  const unused = ["The exception for a.ts load is not needed. Remove it."];
  expect(load(80)).toEqual(unused);
  expect(check("a.ts", ["export {};"], exceptions)).toEqual(unused);
  expect(check("b.ts", ["export {};"], exceptions)).toEqual(unused);
  const styles = { "a.css": { limit: 600, reason: "" } };
  expect(check("a.css", Array(501).fill("/* */"), styles)).toEqual(["The exception for a.css needs a reason."]);
});
