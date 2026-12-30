import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./stack";

export default {
  title: "Components/Layout/Stack",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Stack",
      Example,
      description: "Give a vertical sequence a consistent rhythm.",
      guidance:
        "Use a small gap within a field and a larger gap between sections. Align controls to the start for mixed widths.",
      alternatives: { Group: "the items share a row", Flex: "the direction changes with the width" },
      related: ["Group", "Flex"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Stack", Example, defaults, []) } satisfies StoryObj;
