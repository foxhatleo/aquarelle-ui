import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./loading-overlay";

export default {
  title: "Components/Feedback/LoadingOverlay",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "LoadingOverlay",
      Example,
      description: "Show a pending operation over an existing surface.",
      guidance: "Keep a visible status outside the overlay, and disable the actions below it yourself.",
      accessibility: "Set `aria-busy` on the region while it waits.",
      alternatives: { Skeleton: "there is no content to show yet", Loader: "nothing has to be covered" },
      related: ["Loader", "Skeleton"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("LoadingOverlay", Example, defaults, []) } satisfies StoryObj;
export const Ready = { ...Playground, args: { ...Playground.args, visible: false } };
