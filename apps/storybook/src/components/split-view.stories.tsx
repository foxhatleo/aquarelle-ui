import type { Meta, StoryObj } from "@storybook/react-vite";

import { resize } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./split-view";
export default {
  title: "Components/Layout/SplitView",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "SplitView",
      Example,
      description: "Let a reader resize a list and its detail pane.",
      guidance:
        "The 20 to 80 percent range narrows to keep each pane readable. Narrow layouts stack both panes by default. Set `compactPane` to `primary` or `secondary` to show one pane at a time. Save the size in `onSizeChangeEnd`.",
      accessibility:
        "Focus the divider and use the arrow keys, Home or End to resize the panes. Use `onCompactChange` to move keyboard focus into the visible pane.",
      tryIt:
        "Drag the divider or click it and then click where it should go. Escape cancels. Double-click to restore the initial size.",
      alternatives: {
        Grid: "the columns have a fixed share of the page",
        AppShell: "one side is the navigation of the app",
      },
      related: ["AppShell", "Grid"],
    },
  },
} satisfies Meta;
export const Playground = {
  ...story("SplitView", Example, defaults, ["onSizeChange", "onSizeChangeEnd", "onCompactChange"]),
} satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: resize };
