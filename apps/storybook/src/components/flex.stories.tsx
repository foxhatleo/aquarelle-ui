import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./flex";

export default {
  title: "Components/Layout/Flex",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Flex",
      Example,
      description: "Choose both the direction and alignment of a flexible row.",
      guidance: "Use it when the direction changes with the width.",
      accessibility:
        "A reversed row changes the appearance, not the order of the keyboard. Keep the natural source order.",
      alternatives: { Group: "the items always share a row", Stack: "the items always form a column" },
      related: ["Group", "Stack"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Flex", Example, defaults, []) } satisfies StoryObj;
