import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./paper";

export default {
  title: "Components/Layout/Paper",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Paper",
      Example,
      description: "Set apart a small area with its own surface.",
      guidance:
        "Use space before a surface, and a quiet border before a shadow. Reserve shadows for surfaces that overlap others.",
      alternatives: { Card: "the area sums up one record with a title or an action", Box: "the area needs no surface" },
      related: ["Card", "Box"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Paper", Example, defaults, []) } satisfies StoryObj;
