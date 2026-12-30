import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./figure";

export default {
  title: "Components/Typography and reading/Figure",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Figure",
      Example,
      description: "Keep an illustration together with its caption and credit.",
      guidance:
        "Explain what the image shows in the caption. Use shorter alternate text to convey information the caption leaves out.",
      alternatives: { Image: "the picture needs no caption", AspectRatio: "you only need to reserve space" },
      related: ["AspectRatio", "Callout"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Figure", Example, defaults, []) } satisfies StoryObj;
