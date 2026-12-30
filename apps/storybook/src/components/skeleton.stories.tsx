import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./skeleton";

export default {
  title: "Components/Feedback/Skeleton",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Skeleton",
      Example,
      description: "Reserve space while text or media is loading.",
      guidance: "Draw the shape of what is loading, line by line, so that nothing moves when it arrives.",
      accessibility:
        "Announce the wait once for the whole region, as in this example. Set `aria-busy` on it, and leave out placeholders that can take focus.",
      alternatives: {
        Loader: "you do not know the shape of the result",
        LoadingOverlay: "the old content stays visible while it updates",
      },
      related: ["Loader", "LoadingOverlay"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Skeleton", Example, defaults, []) } satisfies StoryObj;
export const Loaded = { ...Playground, args: { ...Playground.args, visible: false } };
