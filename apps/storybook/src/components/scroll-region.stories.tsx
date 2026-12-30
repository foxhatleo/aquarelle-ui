import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./scroll-region";

export default {
  title: "Components/Layout/ScrollRegion",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "ScrollRegion",
      Example,
      description: "Keep wide content within a named, keyboard-accessible region.",
      guidance: "Put it around content that cannot wrap, such as a wide table.",
      accessibility: "The region becomes a tab stop only while its content overflows. Arrow keys scroll it.",
      tryIt: "Make the window narrower until the region overflows.",
      alternatives: { ScrollArea: "a long list needs a fixed height" },
      related: ["ScrollArea", "Table"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("ScrollRegion", Example, defaults, []) } satisfies StoryObj;
