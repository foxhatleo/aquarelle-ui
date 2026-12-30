import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./app-shell";

export default {
  title: "Components/Layout/AppShell",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "AppShell",
      Example,
      description: "Give a workspace persistent navigation that collapses into a drawer.",
      guidance:
        "A render function can close the drawer on navigation. Keep the skip destination mounted across layout changes. Set `fullPage` when it is the frame of the whole page, and the margin of the body to zero. Set `--aq-rail-size` for navigation of a fixed width. Its props differ from the Mantine component of the same name.",
      tryIt: "Make the window narrower to find the navigation in a drawer.",
      alternatives: {
        SplitView: "a list and its detail share the page and people resize them",
        Drawer: "only a panel of filters or details should open",
      },
      related: ["PageHeader", "SplitView", "Drawer"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("AppShell", Example, defaults, ["onOpenedChange"]) } satisfies StoryObj;
export const FullPage = {
  ...Playground,
  args: { ...Playground.args, fullPage: true },
  // The frame needs a canvas without padding.
  parameters: { ...Playground.parameters, fullPage: true },
};
