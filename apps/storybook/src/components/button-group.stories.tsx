import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./button-group";

export default {
  title: "Components/Actions/ButtonGroup",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "ButtonGroup",
      Example,
      description: "Join two or three actions that work on the same thing.",
      guidance:
        "Join actions that belong together, such as Back and Continue, or an action and its menu. Use a short label on each. On a narrow screen, switch to a vertical `orientation` before the labels begin to wrap.",
      accessibility:
        "Each button stays a separate tab stop. Name the group with `aria-label` when the buttons do not explain themselves.",
      alternatives: {
        SegmentedControl: "one choice stays selected",
        Group: "the actions are independent, such as Save and Cancel",
        Menu: "there are more than three actions",
      },
      related: ["Button", "ActionIconGroup", "Group"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("ButtonGroup", Example, defaults, []) } satisfies StoryObj;
export const Vertical = { ...Playground, args: { ...Playground.args, orientation: "vertical" } };
