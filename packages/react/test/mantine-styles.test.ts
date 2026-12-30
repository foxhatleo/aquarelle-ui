import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { expect, onTestFinished, test } from "vitest";

import { mantineNames, mantineStyles } from "../../../scripts/mantine-styles.mjs";
import * as ui from "../dist/index.js";

const { resolve } = createRequire(import.meta.url);

/** The complete text of a stylesheet, with every file that it imports. */
function load(file: string): string {
  return readFileSync(file, "utf8").replaceAll(/^@import "([^"]+)";/gm, (_, path: string) =>
    load(path.startsWith(".") ? join(dirname(file), path) : resolve(path)),
  );
}
const classNames = (text: string) => new Set(text.match(/\bm_[0-9a-f]+\b/g));
const full = classNames(load(resolve("@mantine/core/styles.layer.css")));
const sheet = load(resolve("@aquarelle-ui/react/styles.css"));
const shipped = classNames(sheet);

/** The classes with rules in Mantine that a component and its members apply. */
function stylesOf(component: unknown): string[] {
  if (!component || !["function", "object"].includes(typeof component)) return [];
  const { classes = {} } = component as { classes?: Record<string, string> };
  const members = Object.entries(component).flatMap(([key, value]) => (/^[A-Z]/.test(key) ? stylesOf(value) : []));
  return [...classNames(Object.values(classes).join(" ")), ...members].filter((name) => full.has(name));
}

test("every public component has its Mantine styles", () => {
  // The component objects name their classes, so this does not rely on how the build finds the files.
  const unstyled = Object.entries(ui).filter(([, component]) => stylesOf(component).some((name) => !shipped.has(name)));
  expect(unstyled.map(([name]) => name)).toEqual([]);
});
test("the stylesheet holds the parts of public components and leaves out the rest of Mantine", () => {
  const mantine = (file: string) => load(resolve(`@mantine/core/styles/${file}.layer.css`));
  // The components do not name the classes of all these files, so the test above would not notice the loss of one.
  const parts = "CheckboxCard RadioCard FloatingIndicator ModalBase Overlay ColorInput ColorPicker ColorSwatch Pill";
  const files = ["baseline", "default-css-variables", "global", "PillsInput", ...parts.split(" ")];
  expect(files.filter((file) => !sheet.includes(mantine(file)))).toEqual([]);
  for (const file of ["Tour", "Cascader", "PhoneInput"])
    expect(
      [...classNames(mantine(file))].filter((name) => !shipped.has(name)),
      file,
    ).not.toEqual([]);
});
test("the theme stylesheet leaves the choice of Mantine files to the application", () => {
  const theme = load(resolve("@aquarelle-ui/react/theme.css"));
  expect(classNames(theme)).toEqual(new Set());
  expect(theme).toMatch(/^@layer mantine, aquarelle;/);
  expect(theme).toContain("--aq-control-sm");
});

function fixture(files: Record<string, string>) {
  const root = mkdtempSync(join(tmpdir(), "aquarelle-styles-"));
  onTestFinished(() => rmSync(root, { recursive: true }));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}
const library = {
  "esm/index.mjs": [
    'import { Card } from "./card/Card.mjs";',
    'import { fade } from "./fade.mjs";',
    'export { Tile as Plate } from "./tile/index.mjs";',
    "export { Card, fade as FADE };",
  ].join("\n"),
  "esm/fade.mjs": 'import "react";\nexport const fade = 1;',
  "esm/card/Card.mjs": 'import {\n  Tile,\n} from "../tile/index.mjs";\nimport css from "./Card.module.css.mjs";',
  "esm/tile/index.mjs": 'export { Tile } from "./Tile.mjs";',
  "esm/tile/Tile.mjs": 'import css from "./Tile.module.css.mjs";\nimport "../base.css.mjs";',
  "styles/base.layer.css": "@layer mantine {:root {}\n}\n",
  "styles/Tile.layer.css": "@layer mantine {.tile {}\n}\n",
  "styles/Card.layer.css": "@layer mantine {.card {}\n}\n",
  "styles.layer.css": "@layer mantine {:root {}\n\n.card {}\n\n.tile {}\n}\n",
};
test("the build follows imports and re-exports, and keeps Mantine's order", () => {
  const core = fixture(library);
  expect(mantineStyles(["Plate"], core)).toEqual(["base", "Tile"]);
  expect(mantineStyles(["Card"], core)).toEqual(["base", "Card", "Tile"]);
  expect(mantineStyles(["FADE"], core)).toEqual([]);
});
test("the build stops when it cannot find the styles of a component", () => {
  expect(() => mantineStyles(["Missing"], fixture(library))).toThrow("does not export Missing");
  const { "styles/Tile.layer.css": _, ...withoutFile } = library;
  expect(() => mantineStyles(["Card"], fixture(withoutFile))).toThrow("no layer stylesheet for Tile");
  const other = { ...library, "styles/Tile.layer.css": "@layer mantine {.other {}\n}\n" };
  expect(() => mantineStyles(["Card"], fixture(other))).toThrow("does not contain Tile.layer.css");
});
test("the build reads names from imports and exports", () => {
  const source = 'import { Card as Base, useProps } from "@mantine/core";\nexport { Tile, } from "@mantine/core";';
  expect(mantineNames(fixture({ "a.js": source, "sub/b.js": 'import { x } from "react";' }))).toEqual([
    "Card",
    "useProps",
    "Tile",
  ]);
  for (const hidden of ['import * as all from "@mantine/core";', 'export { Card } from "@mantine/core/Card";'])
    expect(() => mantineNames(fixture({ "a.js": hidden }))).toThrow("a.js");
});
