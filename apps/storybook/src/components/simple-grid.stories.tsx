import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./simple-grid";

export default {
  title: "Components/Layout/SimpleGrid",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "SimpleGrid",
      Example,
      description: "Arrange equally sized items in responsive columns.",
      guidance: "Use a single column at narrow widths.",
      alternatives: { Grid: "some items are wider than others", Group: "the items keep their own widths" },
      related: ["Grid", "Flex"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("SimpleGrid", Example, defaults, []) } satisfies StoryObj;
