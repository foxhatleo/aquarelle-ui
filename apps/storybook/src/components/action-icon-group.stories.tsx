import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./action-icon-group";

export default {
  title: "Components/Actions/ActionIconGroup",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "ActionIconGroup",
      Example,
      description: "Join a compact set of icon actions.",
      guidance:
        "Join actions that change the same thing, such as the zoom of a map. Put them in the order that people expect to press them.",
      accessibility: "Give each control its own accessible name.",
      alternatives: { ButtonGroup: "the actions need words", SegmentedControl: "one choice stays selected" },
      related: ["ActionIcon", "ButtonGroup"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("ActionIconGroup", Example, defaults, []) } satisfies StoryObj;
