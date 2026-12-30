import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./portal";

export default {
  title: "Components/Overlays/Portal",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Portal",
      Example,
      description: "Render content at the end of the page, outside any container that would clip it.",
      guidance:
        "Modal, Menu, Popover and Tooltip already use a portal. Reach for this one when you position a surface yourself. Nothing renders on the server.",
      accessibility:
        "Its content comes last in the tab order, so move focus there and back. It also sits outside the landmarks of the page, so give it a role and a name.",
      tryIt: "Choose Update tide table. Escape or Dismiss closes the notice and returns to the button.",
      related: ["Modal", "Popover", "FocusTrap"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Portal", Example, defaults, []) } satisfies StoryObj;
