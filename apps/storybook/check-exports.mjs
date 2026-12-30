import assert from "node:assert/strict";

import * as root from "@aquarelle-ui/react";

import inventory from "./src/catalog/inventory.json" with { type: "json" };

// Check the consumer's entry points, including aliases on component objects that
// don't appear in the flat export snapshot. Do not import private source paths.
const { groups, entries, parts, nested, guides, placement } = inventory;
const flatten = (record) => Object.values(record).flat();
const names = [...flatten(groups), ...flatten(parts), ...flatten(guides)];
const apis = [root];
for (const [path, components] of Object.entries(entries)) {
  const api = await import("@aquarelle-ui/react" + path);
  apis.push(api);
  assert.deepEqual(
    Object.keys(api)
      .filter((key) => /^[A-Z]/.test(key))
      .toSorted(),
    components.toSorted(),
    path,
  );
}
assert.equal(new Set(names).size, names.length, "Duplicate catalog entries");
assert.deepEqual(apis.flatMap((api) => Object.keys(api)).toSorted(), names.toSorted(), "Unclassified public export");
const ui = { ...root };
const aliases = new Set(Object.values(ui));
function members(component, name) {
  return Object.entries(component).flatMap(([key, value]) => {
    if (!/^[A-Z]/.test(key) || aliases.has(value)) return [];
    const path = name + "." + key;
    return [path, ...members(value, path)];
  });
}
for (const name of flatten(groups)) {
  if (ui[name]) assert.deepEqual(members(ui[name], name).toSorted(), (nested[name] ?? []).toSorted(), name);
}
const described = [...flatten(nested)];
for (const [owner, children] of Object.entries(parts)) {
  for (const part of children) {
    assert(Object.values(ui[owner]).includes(ui[part]), part);
    described.push(part);
  }
}
assert.deepEqual(Object.keys(placement).toSorted(), described.toSorted(), "Say where each part goes in placement");
