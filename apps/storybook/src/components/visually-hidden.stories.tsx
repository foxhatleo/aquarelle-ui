import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./visually-hidden";

export default {
  title: "Components/Accessibility/VisuallyHidden",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "VisuallyHidden",
      Example,
      description: "Give screen reader users context without adding a visible label.",
      guidance: "Place the hidden text inside its target, and avoid repeating a visible label.",
      alternatives: { SkipLink: "the text is a link to the main content" },
      related: ["SkipLink", "ActionIcon"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("VisuallyHidden", Example, defaults, []) } satisfies StoryObj;
