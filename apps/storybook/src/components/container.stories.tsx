import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./container";

export default {
  title: "Components/Layout/Container",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Container",
      Example,
      description: "Constrain content to a centered reading width.",
      guidance: "Choose the width for its content. A table can be wider than prose.",
      tryIt: "Make the window narrower to see the gutters.",
      alternatives: { Center: "one item belongs in the middle of an empty area" },
      related: ["Center", "Box"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Container", Example, defaults, []) } satisfies StoryObj;
