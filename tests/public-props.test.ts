import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { expect, onTestFinished, test } from "vitest";

import { mantineProps, publicTypes, undocumented } from "../scripts/public-props.mjs";

// Reading the types of the whole package takes longer than the usual limit on a busy machine.
test("public props, labels and data types change deliberately", { timeout: 60000 }, async () => {
  const entries = Object.entries(publicTypes("packages/react"));
  // One file for each entry keeps a review short, and parallel changes to different areas apart.
  for (const [entry, lines] of entries)
    await expect.soft(lines.join("\n") + "\n").toMatchFileSnapshot(`__snapshots__/props/${entry}.txt`);
  // Neither a prop that Modal inherits from Mantine nor a path on this computer belongs in them.
  expect(entries.flatMap(([, lines]) => lines).filter((line) => /^ {2}centered|import\(/.test(line))).toEqual([]);
});

// An update of Mantine can add a prop to any component. Take it only if an application needs it to work, and leave out
// what only changes the look in `packages/react/src/components/props.ts`.
test("components take only the props of Mantine that fit the design", { timeout: 60000 }, async () => {
  const components = Object.entries(mantineProps("packages/react"));
  const names = new Set(components.map(([name]) => name));
  const lines = components
    // Menu.Item is the same component as MenuItem, and a part gets the props of the component it is.
    .filter(([name]) => !name.includes(" ") && !(name.includes(".") && names.has(name.replaceAll(".", ""))))
    .map(([name, props]) => `${name}\n${Object.keys(props).map((prop) => `  ${prop}\n`)}`.replaceAll(",", ""));
  await expect(lines.join("\n")).toMatchFileSnapshot("__snapshots__/props/mantine.txt");
  // These types stand for any color, corner, shadow or movement. The names of props can change, but they say what it is.
  const loose = /Mantine(Color|Gradient|Radius|Shadow|Theme)\b|Transition(Override|Props)\b|TimingFunction|\bStyles\b/;
  const found = components.flatMap(([name, props]) =>
    Object.entries(props).flatMap(([prop, type]) =>
      loose.test(type) || type.includes('"gradient"') ? `${name} ${prop}: ${type}` : [],
    ),
  );
  expect(found).toEqual([]);
});

// Docs and editors show only what the comments say. Say what a property does, and give the default that the code uses.
test("every property that this package adds has a description, and every choice a default", { timeout: 60000 }, () => {
  // The names of schemes, color roles and breakpoints are keys of a Record, which cannot have a comment. The properties
  // that hold them describe them.
  const named = /^DesignOptions\.colors\.(light|dark)\b|^\w+Props\.(c|bg|bd)\.(xs|sm|md|lg|xl)\b/;
  expect(undocumented("packages/react").filter((gap) => !named.test(gap))).toEqual([]);
});

/** The folder of a built package with one entry, beside a small stand-in for Mantine. */
function fixture(declarations: string) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "aquarelle-props-")));
  onTestFinished(() => rmSync(root, { recursive: true }));
  const files = {
    "package.json": JSON.stringify({ exports: { ".": { types: "./dist/index.d.ts", default: "./dist/index.js" } } }),
    "tsconfig.json": JSON.stringify({ compilerOptions: { strict: true, module: "nodenext", types: [] } }),
    "dist/index.d.ts": declarations,
    "node_modules/@mantine/core/package.json": JSON.stringify({ main: "cjs/index.js", types: "lib/index.d.ts" }),
    "node_modules/@mantine/core/cjs/index.js": "",
    "node_modules/@mantine/core/lib/index.d.ts":
      "export interface FieldProps { label?: string; error?: string; size?: string }\nexport interface MenuProps { items: string[] }",
  };
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}
const packageWith = (declarations: string) => publicTypes(fixture(declarations)).root;
test("a component that takes the props of Mantine has its own section", () => {
  const wrapped = 'export type { FieldProps } from "@mantine/core";\nexport declare const Field: ';
  expect(packageWith(wrapped + "(props: { renamed: string }) => null;")).toEqual([
    "Field",
    "  (props: { renamed: string; }): null",
  ]);
});
test("types that applications cannot import are described where they are used", () => {
  const lines = packageWith(
    [
      "type Rule = (file: Source) => string | undefined;",
      "type Source = { size: number };",
      "export interface QueueProps { validate?: Rule }",
      "export {};",
    ].join("\n"),
  );
  expect(lines).toEqual([
    "QueueProps",
    "  validate?: Rule",
    "",
    "Rule (not exported)",
    "  (file: Source) => string | undefined",
    "",
    "Source (not exported)",
    "  size: number",
  ]);
});
test("a required value that can be undefined says so", () => {
  const result = "export interface Result { total: number | undefined; next?: number }";
  expect(packageWith(result)).toEqual(["Result", "  next?: number", "  total: number | undefined"]);
});
test("a type based on Mantine names the props that it leaves out", () => {
  const lines = packageWith(
    [
      'import type { FieldProps as Base } from "@mantine/core";',
      'export type FieldProps = Omit<Base, "label"> & { error?: never };',
      "export interface MenuProps { entries: string[] }",
    ].join("\n"),
  );
  // This menu shares only its name with the one in Mantine.
  expect(lines).toEqual(["FieldProps", "  without error, label", "", "MenuProps", "  entries: string[]"]);
});

test("a missing description is found wherever a public type leads", () => {
  const gaps = undocumented(
    fixture(`
      import type { FieldProps as Base } from "@mantine/core";
      type Check = (file: { bytes: number }) => { reason: string };
      type Link<C> = C extends "a" ? { href: string } | { ref?: undefined } : unknown;
      export interface QueueProps<C> extends Base {
        /** Rejects files. */
        check: Check;
        /** The files. */
        files: readonly ({ kind: "saved"; id: string } | { kind: "new" /* Not a description. */ })[];
        /** Where the queue leads. */
        link: Link<C> & {
          /** Explained. */
          title: string;
        };
        bare: string;
      }
      export declare function useQueue(options: { size: number }): { items: string[] };
    `),
  );
  expect(gaps.map((gap) => gap.replace(" has no description", "")).toSorted()).toEqual([
    "Check().reason",
    "Check(file).bytes",
    "Link.href",
    "QueueProps.bare",
    "QueueProps.files.id",
    "QueueProps.files.kind",
    "useQueue().items",
    "useQueue(options).size",
  ]);
});
test("a missing description is found inside the types that the language provides", () => {
  const members: [type: string, ...gaps: string[]][] = [
    ["() => Promise<{ url: string; whole?: boolean }>", "().url", "().whole", "().whole has no @default"],
    ["AsyncIterable<{ url: string }>", ".url"],
    ["Partial<{ min: number }>", ".min", ".min has no @default"],
    ["Readonly<{ min: number }>", ".min"],
    ['Omit<{ min: number; max: number }, "max">', ".min"],
    ["Record<string, { min: number }>", ".min"],
    ["{ [id: string]: { min: number } }", ".min"],
    // Nothing can describe such a key. The test of the package lists by name the ones that do without.
    ['Record<"start" | "end", string>', ".end", ".start"],
    ["Map<string, { min: number }>", ".min"],
    ["[{ first: string }, { second: string }?]", ".first", ".second"],
  ];
  const lines = members.map(([type], i) => `/** Explained. */\nm${i}: ${type};`);
  const own = `
    type Own = { bare: string };
    export type Tree = {
      /** Explained. */
      branches: Promise<readonly Tree[]>;
      /** Explained. */
      leaves: Set<Own>;
    };
  `;
  const gaps = undocumented(fixture(`${own}export interface PaneProps {\n${lines.join("\n")}\n}`));
  const expected = members.flatMap(([, ...paths], i) =>
    paths.map((path) => `PaneProps.m${i}${path}${path.includes(" ") ? "" : " has no description"}`),
  );
  expect(gaps.toSorted()).toEqual([...expected, "Own.bare has no description"].toSorted());
});
test("an optional switch, number or choice of words needs a default unless the application owns it", () => {
  const property = (text: string) => `/** Explained. */\n${text};`;
  const optional = ["wrap?: boolean", "limit?: number | undefined", 'side?: "start" | "end"', "order?: 1 | 2"];
  const free = [
    "title?: string",
    "onSend?: () => void",
    "required: boolean",
    // The application sets `value`, so only the other half has a default.
    "value?: number",
  ];
  const half = "/**\n * Explained.\n * @default 40\n */\ndefaultValue?: number;";
  const type = `export interface PaneProps {\n${[...optional, ...free].map(property).concat(half).join("\n")} }\nexport {};`;
  expect(undocumented(fixture(type))).toEqual(
    ["wrap", "limit", "side", "order"].map((name) => `PaneProps.${name} has no @default`),
  );
});
