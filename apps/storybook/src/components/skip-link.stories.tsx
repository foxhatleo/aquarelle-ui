import type { Meta, StoryObj } from "@storybook/react-vite";

import { skip } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./skip-link";
export default {
  title: "Components/Accessibility/SkipLink",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "SkipLink",
      Example,
      description: "Let keyboard users bypass repeated navigation.",
      guidance: "Put it first on the page and link to the main content.",
      accessibility: "Make the destination focusable with `tabIndex={-1}`.",
      tryIt: "Press Tab in the example to show the link.",
      related: ["FocusTrap", "Anchor"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("SkipLink", Example, defaults, []) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: skip };
