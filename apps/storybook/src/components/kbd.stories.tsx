import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./kbd";

export default {
  title: "Components/Code/Kbd",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Kbd",
      Example,
      description: "Mark a key or keyboard shortcut in instructions.",
      guidance: "Use the key label the reader sees on their device. Explain the result in surrounding text.",
      alternatives: { Code: "people type the text instead of pressing a key" },
      related: ["Code", "Text"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Kbd", Example, defaults, []) } satisfies StoryObj;
