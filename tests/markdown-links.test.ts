import { expect, test } from "vitest";

import { brokenLinks } from "../scripts/markdown-links.mjs";

const files = ["README.md", "docs/GUIDE.md", "app/(default)/layout.tsx", "docs/Tide log.md"];
const guide =
  "# Guide\n\n## Forms & `useDraft`\n\n## [Tide](https://example.com) log\n\n## Notes\n\n## Notes\n\n" +
  "## _Soft_ and __bold _nested___ parts\n\n## `_private_` and snake_case_name\n\n## \\_open\\_ or part_of_ it\n";
const check = (text: string, file = "docs/NOTES.md") =>
  brokenLinks({ "docs/GUIDE.md": guide, [file]: text }, [...files, file]);

test("a relative link leads to a file or a folder of the repository", () => {
  const good = "[a](GUIDE.md) [b](../README.md) [c](../app) [d](../app/) [e](<../app/(default)/layout.tsx>) [f](..)";
  expect(check(good)).toEqual([]);
  expect(check("[a](../app/(default)/layout.tsx) [b](/README.md) [c](GUIDE.md 'Title')")).toEqual([]);
  expect(check("[a](Tide%20log.md) [b](<Tide log.md>) [c](GUIDE.md (Title))")).toEqual([]);
  expect(check("One\n[layout](../app/layout.tsx) and ![image](sketch.png)")).toEqual([
    "docs/NOTES.md:2 ../app/layout.tsx",
    "docs/NOTES.md:2 sketch.png",
  ]);
  for (const address of ["none.md", "../app/(none)/layout.tsx", "no%20log.md"]) {
    const links = ["", " 'Title'", ' "Title"', " (Title)"].map((title) => `[a](${address}${title})`);
    expect(check(links.join("\n"))).toEqual([1, 2, 3, 4].map((line) => `docs/NOTES.md:${line} ${address}`));
  }
  expect(check("One\n[a](50%.md) [b](GUIDE.md#50%)")).toEqual([
    "docs/NOTES.md:2 50%.md",
    "docs/NOTES.md:2 GUIDE.md#50%",
  ]);
  // A disk that ignores case would find this one.
  expect(check("[guide](guide.md)")).toEqual(["docs/NOTES.md:1 guide.md"]);
  expect(check("See [the\nguide][1].\n\n[1]: GUIDES.md")).toEqual(["docs/NOTES.md:4 GUIDES.md"]);
});

test("an anchor leads to a heading as GitHub names it", () => {
  const good = ["guide", "forms--usedraft", "tide-log", "notes", "notes-1"].map((id) => `[a](GUIDE.md#${id})`);
  expect(check(good.join(" "))).toEqual([]);
  expect(check("[a](GUIDE.md#soft-and-bold-nested-parts) [b](GUIDE.md#_private_-and-snake_case_name)")).toEqual([]);
  expect(check("[a](GUIDE.md#_open_-or-part_of_-it)")).toEqual([]);
  expect(check("# Own\n[a](#own) [b](#other) [c](GUIDE.md#notes-2) [d](../README.md#L3)")).toEqual([
    "docs/NOTES.md:2 #other",
    "docs/NOTES.md:2 GUIDE.md#notes-2",
  ]);
});

test("web addresses and samples of code are not links to check", () => {
  expect(check("[a](https://example.com/a) [b](mailto:a@example.com) <https://example.com>")).toEqual([]);
  expect(check("```md\n[a](none.md)\n# Sample\n```\n`[b](none.md)` and ``[c](`none.md`)``")).toEqual([]);
  expect(check("```md\n# Sample\n```\n[a](#sample)")).toEqual(["docs/NOTES.md:4 #sample"]);
  expect(check("```\nopen\n```\n[a](none.md)\n```\nclosed\n```")).toEqual(["docs/NOTES.md:4 none.md"]);
});

test("a stray backtick does not hide the links after it", () => {
  const broken = ["docs/NOTES.md:3 none.md"];
  expect(check("Press the ` key.\n\n[a](none.md)\n\nUse `x`.")).toEqual(broken);
  for (const next of ["- ", "2. ", "## ", "| "]) {
    expect(check(`One\n${next}Press \`\n${next}[a](none.md) and \`x\``)).toEqual(broken);
  }
  expect(check("One\n\nPress `` or [a](none.md) and `")).toEqual(broken);
  expect(check("The grave\nkey (\\`) opens\n[a](none.md) and `open` closes")).toEqual(broken);
  expect(check("A `sample that\n[a](none.md) wraps` and `ends\\` [b](GUIDE.md) `[c](none.md)`")).toEqual([]);
});
