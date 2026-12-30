import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./blockquote";

export default {
  title: "Components/Typography and reading/Blockquote",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Blockquote",
      Example,
      description: "Set a quoted passage apart from nearby prose.",
      guidance: "Include a visible source, and keep the quotation short.",
      alternatives: { Callout: "the words are yours and need attention" },
      related: ["Text", "Callout"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Blockquote", Example, defaults, []) } satisfies StoryObj;
