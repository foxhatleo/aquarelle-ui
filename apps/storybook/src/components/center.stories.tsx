import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./center";

export default {
  title: "Components/Layout/Center",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Center",
      Example,
      description: "Center one item on both axes.",
      guidance: "Provide enough height for the content to grow when the reader increases text size.",
      alternatives: { Container: "content needs a reading width" },
      related: ["Container", "Stack"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Center", Example, defaults, []) } satisfies StoryObj;
