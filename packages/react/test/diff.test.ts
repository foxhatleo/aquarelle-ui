import { expect, test } from "vitest";

import { numberDiff, parseDiff } from "../src/code/diff.js";

const kinds = (source: string) =>
  parseDiff(source)
    .map(({ kind }) => kind)
    .join(" ");
const patch = (...lines: string[]) => lines.join("\n") + "\n";

test("signs inside a hunk decide the kind, even when the text looks like a file header", () => {
  const source = patch(
    "diff --git a/schema.sql b/schema.sql",
    "index 1c2d3e4..5f6a7b8 100644",
    "--- a/schema.sql",
    "+++ b/schema.sql",
    "@@ -1,3 +1,3 @@ tides",
    " CREATE TABLE tide;",
    "--- drop the old index",
    "+++ counter;",
    "-DROP INDEX tide_idx;",
    "+CREATE INDEX tide_idx;",
  );
  expect(kinds(source)).toBe("header header header header hunk context deletion addition deletion addition");
  const texts = parseDiff(source).map(({ text }) => text);
  expect(texts.join("")).toBe(source);
});

test("line counts end a hunk before the next file, with omitted counts meaning one line", () => {
  const file = ["--- a/one.txt", "+++ b/one.txt", "@@ -1 +1 @@", "--- low", "+++ high"];
  const expected = "header header hunk deletion addition";
  expect(kinds(patch(...file, ...file))).toBe(`${expected} ${expected}`);
});

test("a new file, a missing final newline and an empty context line keep their counts", () => {
  const added = patch("--- /dev/null", "+++ b/a.txt", "@@ -0,0 +1,2 @@", "+one", "+++ two", "--- b", "+++ c");
  expect(kinds(added)).toBe("header header hunk addition addition header header");
  const marker = "\\ No newline at end of file";
  const unfinished = patch("@@ -1,3 +1,3 @@", " a", "", "--- old", marker, "+++ new", marker);
  expect(kinds(unfinished)).toBe("hunk context context deletion note addition note");
});

test("a hunk with too large a count ends at the next file or hunk", () => {
  const hunk = ["@@ -1,9 +1,9 @@", "-a", "+b"];
  const git = ["diff --git a/x b/x", "--- a/x", "+++ b/x", "@@ -1 +1 @@", "--- a", "+++ b"];
  expect(kinds(patch(...hunk, ...hunk, ...git))).toBe(
    "hunk deletion addition hunk deletion addition header header header hunk deletion addition",
  );
});

test("a rename without changes stays a header until the next file", () => {
  const rename = ["diff --git a/x b/y", "similarity index 100%", "rename from x", "rename to y"];
  const source = patch(...rename, ...rename, "--- a/z", "+++ b/z", "@@ -1 +1 @@", "-a", "+b");
  expect(kinds(source)).toBe("header ".repeat(10) + "hunk deletion addition");
});

test("fragments without hunks use their signs", () => {
  expect(kinds("-- one\n+two\n three\nfour")).toBe("deletion addition context context");
  expect(kinds("--- drop the old index\n-DROP INDEX tide_idx;\n+++counter")).toBe("deletion deletion addition");
  expect(kinds("-a\r\n+b\r\n")).toBe("deletion addition");
  expect(kinds("")).toBe("context");
});

test("a Git fragment without file headers or hunks keeps its changes", () => {
  const git = ["diff --git a/x b/x", "index 1c2d3e4..5f6a7b8 100644"];
  expect(kinds(patch(...git, "-low", "+high", " same", "loose"))).toBe(
    "header header deletion addition context context",
  );
  expect(kinds(patch(...git, " same", "-low"))).toBe("header header context deletion");
  const binary = ["old mode 100644", "new mode 100755", "Binary files a/x and b/x differ"];
  expect(kinds(patch(...git, ...binary, ...git, "-low"))).toBe("header ".repeat(7) + "deletion");
});

test("a Git diff that stops inside its file headers shows no change", () => {
  const start = "diff --git a/x b/x\nindex 1c2d3e4..5f6a7b8 100644\n--- a/x";
  expect(kinds(start)).toBe("header header header");
  // The "+++" line of a growing diff arrives in pieces.
  for (const rest of ["\n", "\n+", "\n+++", "\n+++ ", "\n+++ b/x"])
    expect(new Set(kinds(start + rest).split(" ")), JSON.stringify(rest)).toEqual(new Set(["header"]));
  expect(kinds(`${start}\n+high\n`)).toBe("header header deletion addition");
});

test("an unsigned line starting with @@ is a hunk only beside real hunks", () => {
  expect(kinds("@@directive\n-a\n+b\n@@ -1 loose")).toBe("context deletion addition context");
  expect(kinds(patch("diff --git a/x b/x", "@@directive", "-a"))).toBe("header context deletion");
  expect(kinds(patch("@@ -1 +1 @@", "-a", "+b", "@@ ... @@"))).toBe("hunk deletion addition hunk");
  expect(kinds(patch("@@@ -1,2 -1,2 +1,2 @@@"))).toBe("hunk");
});

test("a hunk with too large a count ends at bare file headers", () => {
  const headers = ["--- a/two.txt", "+++ b/two.txt", "@@ -1 +1 @@"];
  const change = ["-a", "+b"];
  const expected = "hunk deletion addition header header hunk deletion addition";
  for (const count of ["-1,9 +1,9", "-1,3 +1,2", "-1 +1,2"])
    expect(kinds(patch(`@@ ${count} @@`, ...change, ...headers, ...change)), count).toBe(expected);
  // These counts are right: the pair is the last change, and another hunk of the same file follows.
  expect(kinds(patch("@@ -1,2 +1,2 @@", " same", "--- low", "+++ high", "@@ -8 +8 @@", ...change))).toBe(
    "hunk context deletion addition hunk deletion addition",
  );
});

const places = (source: string, start?: number) =>
  numberDiff(parseDiff(source), start).map(({ before, after }) => `${before ?? "-"}:${after ?? "-"}`);

test("each hunk sets the line numbers of both files", () => {
  const first = ["--- a/x", "+++ b/x", "@@ -5,3 +7,3 @@ heading", " same", "-a", "+b", " same"];
  const second = ["@@ -20 +22 @@", "-a", "\\ No newline at end of file", "+b", "\\ No newline at end of file"];
  expect(places(patch(...first, ...second), 9)).toEqual(
    ["-:-", "-:-", "-:-", "5:7", "6:-", "-:8", "7:9"].concat(["-:-", "20:-", "-:-", "-:22", "-:-"]),
  );
  expect(places(patch("@@ -0,0 +1,2 @@", "+a", "+b"))).toEqual(["-:-", "-:1", "-:2"]);
});

test("a fragment without hunks counts from its first line", () => {
  expect(places(" same\n-a\n+b\n same")).toEqual(["1:1", "2:-", "-:2", "3:3"]);
  expect(places(patch("diff --git a/x b/x", "-a", "+b"), 12)).toEqual(["-:-", "12:-", "-:12"]);
});

test("lines without a known place have no number", () => {
  expect(places(patch("Fix the depth", "@@ -3 +3 @@", "-a", "+b", "--- a/y", "+++ b/y", "@@ -8 +8 @@", " c"))).toEqual([
    "-:-",
    "-:-",
    "3:-",
    "-:3",
    "-:-",
    "-:-",
    "-:-",
    "8:8",
  ]);
  // The ranges of a merge diff have more than two sides.
  expect(places(patch("@@@ -1,2 -1,2 +1,2 @@@", "  same"))).toEqual(["-:-", "-:-"]);
});
