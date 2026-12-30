import type { Meta, StoryObj } from "@storybook/react-vite";

import { groupChoice } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./radio-group";
export default {
  title: "Components/Inputs/RadioGroup",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "RadioGroup",
      Example,
      description: "Choose one option from a short list that stays in view.",
      guidance:
        "Give each option a stable `value`, and select the most common one when it is safe. Put an error on the group, not on one option.",
      accessibility: "Arrow keys move the choice. Tab enters and leaves the group.",
      alternatives: {
        Select: "there are more than about six options",
        SegmentedControl: "the options are one or two words and apply at once",
        CheckboxGroup: "people can choose more than one",
      },
      related: ["Radio", "FormSection"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("RadioGroup", Example, defaults, ["onChange"]) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: groupChoice };
export const Invalid = {
  ...Playground,
  args: {
    ...Playground.args,
    description: "Only this team can edit the record.",
    error: "Choose a team that is on site.",
  },
};
