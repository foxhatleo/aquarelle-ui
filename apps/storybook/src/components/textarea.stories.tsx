import type { Meta, StoryObj } from "@storybook/react-vite";

import { typeField } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./textarea";
export default {
  title: "Components/Inputs/Textarea",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Textarea",
      Example,
      description: "Let people compose a note across multiple lines.",
      guidance: "Set a useful minimum height, and let the field grow with `autosize`.",
      alternatives: { TextInput: "the answer fits on one line", Composer: "people send messages in a conversation" },
      related: ["TextInput", "Composer"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Textarea", Example, defaults, ["onChange"]) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: typeField };
export const Disabled = { ...Playground, args: { ...Playground.args, disabled: true } };
