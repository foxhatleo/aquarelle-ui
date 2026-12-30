import * as mantine from "@mantine/core";

import inventory from "../../../apps/storybook/src/catalog/inventory.json" with { type: "json" };

/**
 * Every component that this package writes itself, from the inventory of the catalog. The build of the catalog fails
 * when an export is missing there, so a new component reaches the tests that use this list. The feature entries hold
 * only originals. In the main entry they are the ones that Mantine does not have.
 */
export const originals = [
  ...Object.values(inventory.entries).flat(),
  ...Object.values(inventory.groups)
    .flat()
    .filter((name) => !(name in mantine)),
].filter((name, i, all) => all.indexOf(name) === i);
