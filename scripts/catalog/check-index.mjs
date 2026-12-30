import assert from "node:assert/strict";

import inventory from "../../apps/storybook/src/catalog/inventory.json" with { type: "json" };

// A replay shows the same as another story, but plays its interaction for the tests.
const replays = ["Interaction", "Activate", "Clear Multiple", "Review Workflow", "Validation"];

export function checkCatalog(entries) {
  const list = Object.values(entries);
  assert.deepEqual(
    [...new Set(list.map((e) => e.title.split("/")[0]))],
    ["Start here", "Foundations", "Patterns", "Components", "Workflows"],
    "Unexpected order of sections",
  );
  const parts = [inventory.parts, inventory.nested].flatMap((owners) => Object.values(owners).flat());
  const hidden = new Set([...parts, ...replays]);
  assert.deepEqual(
    list.filter((e) => e.tags.includes("dev") === hidden.has(e.name)).map((e) => e.id),
    [],
    'Tag the stories of parts and replays with "!dev", and no others',
  );
  const tree = Object.groupBy(
    list.filter((e) => e.title.startsWith("Components/")),
    (e) => e.title,
  );
  const titles = [];
  for (const [group, names] of Object.entries(inventory.groups)) {
    for (const name of names) {
      const title = "Components/" + group + "/" + name;
      titles.push(title);
      const [docs, playground, ...rest] = tree[title] ?? [];
      assert.equal(docs?.type, "docs", title);
      assert.equal(playground?.name, "Playground", title);
      assert.equal(playground?.type, "story", title);
      assert.equal(docs.id, playground.id.replace(/--playground$/, "--docs"), title);
      for (const part of [...(inventory.parts[name] ?? []), ...(inventory.nested[name] ?? [])]) {
        assert.equal(rest.filter((e) => e.type === "story" && e.name === part).length, 1, part);
      }
    }
  }
  assert.deepEqual(Object.keys(tree), titles, "The component pages do not follow the inventory");
  // The component index shows these beside the names.
  const known = Object.values(inventory.groups).flat();
  for (const name of Object.keys(inventory.aliases)) assert(known.includes(name), "Alias for unlisted " + name);
}
