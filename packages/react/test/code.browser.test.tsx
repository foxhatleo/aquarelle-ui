import { expect, test } from "vitest";

import "../src/code/styles.css";
import { CodeBlock, DiffViewer } from "../src/code/index.js";
import { render } from "./render.js";

const patch = `--- a/schema.sql
+++ b/schema.sql
@@ -1,3 +1,3 @@
 CREATE TABLE tide;
--- drop the old index
-DROP INDEX tide_idx;
+++ counter;
+CREATE INDEX tide_idx;
`;

test("a removed SQL comment and an added increment keep the colors of a change", async () => {
  const { container } = await render(<DiffViewer source={patch} />);
  const color = (text: string) => {
    const line = Array.from(container.querySelectorAll("[data-syntax]")).find((node) => node.textContent === text);
    return getComputedStyle(line!).color;
  };
  const deleted = color("-DROP INDEX tide_idx;");
  const added = color("+CREATE INDEX tide_idx;");
  const muted = color("--- a/schema.sql");
  expect(new Set([deleted, added, muted]).size).toBe(3);
  expect(color("--- drop the old index")).toBe(deleted);
  expect(color("+++ counter;")).toBe(added);
  expect(color("+++ b/schema.sql")).toBe(muted);
  expect(color("@@ -1,3 +1,3 @@")).toBe(muted);
  expect(container.querySelector("code")!.textContent).toBe(patch);
});

test("a message part spread onto a code block brings only its props to the page", async () => {
  // Data from a server can hold more than its type says.
  const part = {
    type: "code",
    source: "depth = 16",
    title: "Depth",
    dangerouslySetInnerHTML: { __html: "<img alt='injected'>" },
    "data-part": "a",
  };
  const { container } = await render(<CodeBlock {...part} />);
  const root = container.querySelector(".aq-snippet")!;
  expect(root.getAttributeNames().toSorted()).toEqual(["class", "data-part", "data-wrap"]);
  expect(container.querySelector("img")).toBeNull();
  expect(container.querySelector("code")!.textContent).toBe("depth = 16");
});
