import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

import inventory from "../../apps/storybook/src/catalog/inventory.json" with { type: "json" };
import { components as presets } from "../../packages/react/dist/theme/components.js";
import { withTypes } from "../public-props.mjs";
import { defineTypes } from "./types.mjs";
import { usageFor } from "./usage.mjs";

const directory = resolve(import.meta.dirname, "../../apps/storybook");
const cache = resolve(directory, ".cache");
mkdirSync(cache, { recursive: true });
const file = resolve(cache, "props.ts");
const defaults = {
  button:
    "ActionIcon Button CloseButton MenuItem Menu.Sub.Item Pagination.Next Pagination.Previous Pagination.First Pagination.Last UnstyledButton",
  a: "Anchor NavLink",
  input: "Input",
  img: "Image",
  p: "Text",
  div: "Avatar BackgroundImage Badge Box Card CardSection Center Flex Paper",
};
const hosts = Object.fromEntries(
  Object.entries(defaults).flatMap(([tag, names]) => names.split(" ").map((name) => [name, tag])),
);
const generics = { FileButton: "<boolean>", FileInput: "<boolean>", DataTable: "<Row>" };
const all = [
  // Not a component with a page. The Theme page lists its props.
  "AquarelleProvider",
  ...Object.values(inventory.groups).flat(),
  ...Object.values(inventory.parts).flat(),
  ...Object.values(inventory.nested).flat(),
];
const imports = ["", ...Object.keys(inventory.entries)];
function signature(name) {
  const entry = imports.findIndex((path) => inventory.entries[path]?.includes(name));
  const type = hosts[name] ? '<"' + hosts[name] + '">' : (generics[name] ?? "");
  return "Parameters<typeof ui" + Math.max(0, entry) + "." + name + type + ">[0]";
}
const lines = imports.map((path, i) => "import type * as ui" + i + ' from "@aquarelle-ui/react' + path + '";');
lines.push(
  "interface Row {}",
  "export type Props = {",
  ...all.map((name) => JSON.stringify(name) + ": " + signature(name) + ";"),
  "}",
);
writeFileSync(file, lines.join("\n"));
// Typecheck the exact usage shown in Docs. A JSX spread in a wrapper can
// otherwise hide both missing required callbacks and misspelled initial props.
function checkExamples() {
  const usage = {};
  const modules = Object.fromEntries(
    Object.entries(inventory.entries).flatMap(([path, names]) => names.map((name) => [name, path])),
  );
  modules.useUploads = modules.UploadQueue;
  modules.NotificationHandle = modules.NotificationQueue;
  mkdirSync(resolve(cache, "usage"), { recursive: true });
  const checks = Object.values(inventory.groups)
    .flat()
    .flatMap((name) => {
      const stem = name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
      usage[name] = usageFor(name, modules);
      writeFileSync(resolve(cache, "usage", stem + ".tsx"), usage[name]);
      return [
        `import "./usage/${stem}";`,
        `import * as ${name} from "../src/components/${stem}";`,
        `export const demo${name}=<${name}.Example {...${name}.defaults}/>;`,
        `export type ${name}Props=Check<Exclude<keyof typeof ${name}.defaults,Keys<Props["${name}"]>>>;`,
      ];
    });
  writeFileSync(
    resolve(cache, "check-examples.tsx"),
    [
      'import type {Props} from "./props";',
      "type Keys<T> = T extends unknown ? keyof T : never;",
      "type Check<T extends never> = T;",
      ...checks,
    ].join("\n"),
  );
  return usage;
}
const output = withTypes([file], resolve(directory, "tsconfig.json"), (extractor, program) => {
  const errors = program.getSemanticDiagnostics([file]);
  if (errors.length) throw Error(JSON.stringify(errors).slice(0, 1500));
  const target = extractor.checker.getTypeAtLocation(program.getSourceFile(file).statements.at(-1));
  const { index, fields } = extract(extractor, target);
  const own = fields.filter((field) => field.origin === "aquarelle").map((field) => field.type);
  const types = defineTypes(extractor, program, own, (member) => recordOf(member, "aquarelle"));
  return { index, fields, types };
});
output.usage = checkExamples();
writeFileSync(resolve(cache, "props.json"), JSON.stringify(output));

function extract(extractor, target) {
  const components = extractor.checker.getPropertiesOfType(target);
  const fields = extractor.properties(extractor.checker.getTypeOfSymbol(components));
  const described = extractor.describe([...new Set(fields.flat())]);
  const result = [],
    ids = new Map(),
    refs = new Map();
  function add(record) {
    const key = JSON.stringify(record);
    if (!ids.has(key)) ids.set(key, result.push(record) - 1);
    return ids.get(key);
  }
  for (const [property, member] of described) refs.set(property, add(recordOf(member, originOf(property))));
  const index = Object.fromEntries(
    components.map((entry, i) => [
      entry.name,
      renderable(fields[i].filter((p) => refs.has(p)).map((p) => refs.get(p))),
    ]),
  );
  // An input element has no content, so React rejects the props that its native type inherits for it.
  function renderable(records) {
    const isInput = records.some((id) => result[id].name === "onInput" && result[id].type.includes("HTMLInputElement"));
    if (!isInput) return records;
    return records.filter(
      (id) => result[id].origin !== "native" || !["children", "dangerouslySetInnerHTML"].includes(result[id].name),
    );
  }
  for (const name of all) assert(index[name]?.length || ["FocusTrap.InitialFocus"].includes(name), name);
  applyPresets(index, result, add);
  console.log("Indexed", all.length, "component signatures,", result.length, "distinct prop definitions");
  return { index, fields: result };
}
/** What the catalog keeps about a prop, or about a member of a type that a prop names. */
function recordOf({ name, type, required, comment, initial, value }, origin) {
  const members = value.isUnionType() ? value.getTypes() : [];
  const options = members
    .filter((member) => member.isStringLiteralType() || member.isNumberLiteralType())
    .map((member) => member.value)
    .toSorted(bySize);
  return {
    name,
    type,
    origin,
    required: required || undefined,
    description: descriptionForGuide(comment),
    initial,
    options: options.length && options.length < 32 ? options : undefined,
  };
}
/** The compiler sorts literals by name. Put sizes in their own order, with plain ones before compact-md and the like. */
function bySize(a, b) {
  const [first, second] = [a, b].map((value) => /^(.*-)?(xs|sm|md|lg|xl)$/.exec(value));
  if (!first || !second) return 0;
  const [, group = "", size] = first;
  const [, other = "", next] = second;
  const scale = ["xs", "sm", "md", "lg", "xl"];
  return group.localeCompare(other) || scale.indexOf(size) - scale.indexOf(next);
}
/** Replace the defaults of Mantine that the theme of Aquarelle changes. */
function applyPresets(index, records, add) {
  const names = new Map(all.map((name) => [name.replaceAll(".", ""), name]));
  const changed = {};
  for (const [key, { defaultProps = {} }] of Object.entries(presets())) {
    // The picker of ColorInput is not exported, so it has no page.
    if (key === "ColorPicker") continue;
    // Accordion and NavLink use this Mantine component inside, so the theme sets it. Applications cannot import it.
    if (key === "Collapse") continue;
    for (const [prop, value] of Object.entries(defaultProps)) {
      const initial = literal(value);
      if (initial === undefined) continue;
      const name = names.get(key);
      assert(name, "The theme sets " + prop + " of " + key + ", which the catalog does not list");
      const at = index[name].findIndex((id) => records[id].name === prop);
      // The theme also decides what an application cannot pass, such as how long a dialog takes to open.
      if (at < 0) continue;
      const record = records[index[name][at]];
      // Components share the record of a prop they inherit, such as aria-label. Only this one gets the default.
      index[name][at] = add({
        ...record,
        // Some descriptions end with the default they had.
        description: record.description?.replace(/,? (?:default is|by default) .*$/, ""),
        initial,
        themed: true,
      });
      (changed[name] ??= []).push(prop);
    }
  }
  for (const name of all) {
    const themed = index[name].map((id) => records[id]).filter((record) => record.themed);
    assert.deepEqual(themed.map((record) => record.name).toSorted(), changed[name]?.toSorted() ?? [], name);
  }
}
/** A value as written in a declaration, or undefined for one with a function in it. */
function literal(value) {
  if (typeof value === "function") return undefined;
  if (typeof value === "string") return "'" + value + "'";
  if (Object(value) !== value) return String(value);
  const entries = Object.entries(value).map(([key, item]) => [/^\w+$/.test(key) ? key : literal(key), literal(item)]);
  if (entries.some(([, text]) => text === undefined)) return undefined;
  return "{ " + entries.map((entry) => entry.join(": ")).join(", ") + " }";
}
/** Who declares a prop. With several declarations, the first of these wins. */
function originOf({ declarations }) {
  // Props built from a name, such as those of a controlled value, have no declaration. They are ours.
  if (!declarations.length) return "aquarelle";
  const origins = [
    ["aquarelle", "/packages/react/dist/"],
    ["component", "/@mantine/core/lib/components/"],
    ["style", "/@mantine/core/lib/core/box/style-props/"],
    ["styling", "/@mantine/core/lib/core/styles-api/"],
    ["styling", "/@mantine/core/lib/core/box/"],
    ["root", "/@mantine/core/lib/core/factory/"],
    ["native", "/@types/react/"],
  ];
  // TypeScript preserves Mantine's "Box" directory on case-sensitive file systems and folds it on others.
  const paths = declarations.map(({ path }) => path.toLowerCase());
  const origin = origins.find(([, folder]) => paths.some((path) => path.includes(folder)));
  assert(origin, "Unknown declaration in " + declarations.map(({ path }) => path));
  return origin[0];
}
// Docs and Controls share prose imported from dependency declarations. Leave
// type signatures, literal defaults and possible control values intact.
function descriptionForGuide(comment) {
  if (!comment) return undefined;
  return comment.replace(/ +\u2014 +([a-z]?)/gi, (_, first) => ". " + first.toUpperCase()).replace(/ +\u00b7 +/g, ", ");
}
