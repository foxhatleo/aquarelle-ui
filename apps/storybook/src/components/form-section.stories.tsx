import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./form-section";

export default {
  title: "Components/Forms/FormSection",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "FormSection",
      Example,
      description: "Give a set of related fields a shared legend.",
      guidance:
        "Keep individual fields labeled. Set `order` to the heading level that fits the page. Use the description for instructions that apply to the whole section. Leave `xl` space between sections with a heading.",
      alternatives: { Fieldset: "a few fields need a frame and no instructions" },
      related: ["TextInput", "ErrorSummary"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("FormSection", Example, defaults, []) } satisfies StoryObj;
