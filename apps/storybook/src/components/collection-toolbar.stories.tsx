import type { Meta, StoryObj } from "@storybook/react-vite";

import { search } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./collection-toolbar";
export default {
  title: "Components/Data display/CollectionToolbar",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "CollectionToolbar",
      Example,
      description: "Put a labeled search field beside collection actions.",
      guidance: "Update the results when the search changes, and keep the actions for the whole collection beside it.",
      accessibility: "Announce the new number of results.",
      alternatives: { DataTable: "the collection is a table, which has a toolbar of its own" },
      related: ["DataTable", "TextInput"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("CollectionToolbar", Example, defaults, ["onSearchChange"]) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: search };
