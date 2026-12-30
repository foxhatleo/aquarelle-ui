import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./text";

export default {
  title: "Components/Typography and reading/Text",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Text",
      Example,
      description: "Style a short paragraph or a supporting label.",
      guidance:
        "Leave the size out for text beside controls. Pick a larger one for a few words that stand alone, and try longer translations.",
      alternatives: { Title: "the words name a section", Blockquote: "the words belong to someone else" },
      related: ["Title", "Blockquote"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Text", Example, defaults, []) } satisfies StoryObj;
