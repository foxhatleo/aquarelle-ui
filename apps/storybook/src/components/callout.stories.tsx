import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./callout";

export default {
  title: "Components/Typography and reading/Callout",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Callout",
      Example,
      description: "Bring a note or warning into the flow of an article.",
      guidance: "Use a concise title and include the relevant instruction in text.",
      accessibility: "A callout is part of the text. A screen reader reads it in place and does not announce it.",
      alternatives: {
        Alert: "the message appears in answer to something people did",
        Blockquote: "the words belong to someone else",
      },
      related: ["Alert", "StatusIndicator"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Callout", Example, defaults, []) } satisfies StoryObj;
export const Warning = { ...Playground, args: { ...Playground.args, tone: "warning" } };
