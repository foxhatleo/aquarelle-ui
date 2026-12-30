import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./close-button";

export default {
  title: "Components/Actions/CloseButton",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "CloseButton",
      Example,
      description: "Dismiss a nearby panel or card with a familiar close mark.",
      guidance: "Place it at the end of the header of the panel that it closes.",
      accessibility:
        "Name the surface being closed. If the trigger disappears, return focus to the control that opened the panel.",
      alternatives: { ActionIcon: "the icon does something other than close" },
      related: ["ActionIcon", "Drawer"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("CloseButton", Example, defaults, ["onClick"]) } satisfies StoryObj;
