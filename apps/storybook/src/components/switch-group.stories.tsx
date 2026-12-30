import type { Meta, StoryObj } from "@storybook/react-vite";

import { groupChoice } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./switch-group";
export default {
  title: "Components/Inputs/SwitchGroup",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "SwitchGroup",
      Example,
      description: "Turn related settings on or off under one label.",
      guidance:
        "Give each setting a stable `value`, and save it as soon as it changes. Put an error on the group when saving fails.",
      alternatives: {
        CheckboxGroup: "the choices wait for the form to be submitted",
        SegmentedControl: "only one of the options can be on",
      },
      related: ["Switch", "FormSection"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("SwitchGroup", Example, defaults, ["onChange"]) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: groupChoice };
export const Invalid = {
  ...Playground,
  args: {
    ...Playground.args,
    description: "We send these by email.",
    error: "We could not save your choice. Try again.",
  },
};
