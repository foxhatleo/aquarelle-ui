import type { Meta, StoryObj } from "@storybook/react-vite";

import { segment } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./segmented-control";
export default {
  title: "Components/Inputs/SegmentedControl",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "SegmentedControl",
      Example,
      description: "Switch between a few views or modes, with the current one always in sight.",
      guidance:
        "Use it for two to five labels of one or two words. A choice applies at once, and one is always selected.",
      accessibility: "Give the group a name. Arrow keys change the selection.",
      alternatives: {
        ButtonGroup: "each press runs an action and nothing stays selected",
        Tabs: "each choice shows a panel of its own",
        RadioGroup: "the options need longer labels or wait for the form",
        Switch: "the choice is only on or off",
      },
      related: ["Tabs", "RadioGroup"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("SegmentedControl", Example, defaults, ["onChange"]) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: segment };
export const Disabled = { ...Playground, args: { ...Playground.args, disabled: true } };
