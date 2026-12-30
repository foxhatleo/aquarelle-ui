import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./status-indicator";

export default {
  title: "Components/Feedback/StatusIndicator",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "StatusIndicator",
      Example,
      description: "Pair a status word with a distinct mark and semantic color.",
      guidance: "Use one or two words, such as Synced. Choose the tone that matches them.",
      accessibility:
        "The words carry the meaning without color. Put a live region around them only for a change that needs an announcement.",
      alternatives: {
        Badge: "the word names a category that does not change",
        Alert: "people need an explanation or have to act",
        NotificationQueue: "the news matters for a moment only",
      },
      related: ["Badge", "Alert"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("StatusIndicator", Example, defaults, []) } satisfies StoryObj;
export const Warning = { ...Playground, args: { ...Playground.args, tone: "warning", children: "Review due" } };
export const Failure = { ...Playground, args: { ...Playground.args, tone: "danger", children: "Offline" } };
