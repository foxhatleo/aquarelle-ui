import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "vitest";

const source = join(import.meta.dirname, "../src");
const files = (directory: string, extension: RegExp) =>
  readdirSync(directory, { recursive: true, encoding: "utf8" })
    .filter((name) => extension.test(name))
    .map((name) => readFileSync(join(directory, name), "utf8"));
const classes = (texts: string[]) => new Set(texts.flatMap((text) => text.match(/\baq-[a-z]+(?:-[a-z]+)*/g) ?? []));

test("the main stylesheet leaves the classes of a feature to that feature", () => {
  const folders = readdirSync(source, { withFileTypes: true }).filter((entry) => entry.isDirectory());
  const features = folders.filter(({ name }) => readdirSync(join(source, name)).includes("styles.css"));
  expect(features.length).toBe(9);
  const optional = features.filter(({ name }) => name !== "styles");
  const shared = folders.filter((folder) => !features.includes(folder));
  const own = classes(shared.flatMap(({ name }) => files(join(source, name), /\.tsx?$/)));
  const theirs = classes(optional.flatMap(({ name }) => files(join(source, name), /\.tsx$/)));
  // An application can set these by itself, so they are on every page.
  const offered = classes([readFileSync(join(source, "../../../docs/TYPOGRAPHY.md"), "utf8")]);
  const main = classes(files(join(source, "styles"), /\.css$/));
  expect([...main].filter((name) => theirs.has(name) && !own.has(name) && !offered.has(name))).toEqual([]);
});
