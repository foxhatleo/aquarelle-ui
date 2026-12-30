import type { Meta, StoryObj } from "@storybook/react-vite";

import { groupChoice } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./checkbox-group";
export default {
  title: "Components/Inputs/CheckboxGroup",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "CheckboxGroup",
      Example,
      description: "Choose any number of options that answer one question.",
      guidance:
        "Give each option a stable `value`. The options take effect when the form is submitted. Put an error on the group, not on one option.",
      alternatives: {
        RadioGroup: "only one option can be chosen",
        SwitchGroup: "each option applies at once",
        MultiSelect: "the list is too long to keep in view",
      },
      related: ["Checkbox", "FormSection"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("CheckboxGroup", Example, defaults, ["onChange"]) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: groupChoice };
export const Invalid = {
  ...Playground,
  args: { ...Playground.args, description: "Each team gets its own copy.", error: "Choose at least two teams." },
};
