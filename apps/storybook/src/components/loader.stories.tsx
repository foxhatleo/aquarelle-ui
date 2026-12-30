import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./loader";

export default {
  title: "Components/Feedback/Loader",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Loader",
      Example,
      description: "Signal an operation of unknown duration.",
      guidance:
        "Say in words what is going on, beside the loader. It suits a small spot, such as a button or the end of a line of text.",
      alternatives: {
        Progress: "you can measure how much is left, or the wait fills a line or a card",
        Skeleton: "you know the shape of what is loading",
        LoadingOverlay: "the old content stays visible while it updates",
      },
      related: ["Progress", "Skeleton"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Loader", Example, defaults, []) } satisfies StoryObj;
