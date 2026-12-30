import { globSync, readFileSync } from "node:fs";

import { expect, test } from "vitest";

// Every sheet that react and prose ship. The build copies the sources into them, comments included.
const sheets = globSync("packages/{react,prose}/dist/*.css");

test("the shipped styles use no selector that an older supported browser would drop with its whole rule", () => {
  expect(sheets.length).toBeGreaterThanOrEqual(5);
  const found = sheets.flatMap((file) => {
    const css = readFileSync(file, "utf8").replaceAll(/\/\*[^]*?\*\//g, "");
    // Match the dir attribute, and write one :lang() for each language inside :is(). A tool may turn one into the other.
    return (css.match(/^.*(?::dir\(|:lang\([^)]*,).*$/gm) ?? []).map((line) => `${file} ${line.trim()}`);
  });
  expect(found).toEqual([]);
});
