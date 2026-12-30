import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./code";

export default {
  title: "Components/Code/Code",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Code",
      Example,
      description: "Distinguish a short literal or identifier within a sentence.",
      guidance: "Keep identifiers intact, as people type them.",
      alternatives: { CodeBlock: "the code is long, numbered or meant for copying", Kbd: "the text is a key to press" },
      related: ["CodeBlock", "Kbd"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Code", Example, defaults, []) } satisfies StoryObj;
