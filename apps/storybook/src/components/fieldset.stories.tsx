import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./fieldset";

export default {
  title: "Components/Inputs/Fieldset",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Fieldset",
      Example,
      description: "Frame a small group of related fields under one legend.",
      guidance:
        "Keep a label on every field, because the legend names only the group. Set `disabled` to turn off the whole group.",
      alternatives: {
        FormSection: "a larger part of the form has its own instructions",
        RadioGroup: "the group is a single choice",
      },
      related: ["FormSection", "Input", "RadioGroup"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Fieldset", Example, defaults, []) } satisfies StoryObj;
export const Filled = { ...Playground, args: { ...Playground.args, variant: "filled" } };
export const Disabled = { ...Playground, args: { ...Playground.args, disabled: true } };
