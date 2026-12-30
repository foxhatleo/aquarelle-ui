import { List } from "@aquarelle-ui/react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./list";
export default {
  title: "Components/Typography and reading/List",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "List",
      Example,
      description: "Present a set of related items in reading order.",
      guidance: "Choose an ordered list when the sequence matters. Use one `List.Item` per step.",
      alternatives: { Timeline: "each item has a date", Table: "the items have several values to compare" },
      related: ["Text", "Timeline"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("List", Example, defaults, []) } satisfies StoryObj;

export const ListItem = {
  ...story(
    "ListItem",
    (props: Record<string, unknown>) => (
      <List>
        <List.Item {...props} />
      </List>
    ),
    { children: "Record the depth" },
    [],
  ),
  name: "ListItem",
  tags: ["!dev"],
};
