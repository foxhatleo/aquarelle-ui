import type { Meta, StoryObj } from "@storybook/react-vite";

import { numberEntry } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./number-input";
export default {
  title: "Components/Inputs/NumberInput",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "NumberInput",
      Example,
      description: "Enter a precise measurement within a range.",
      guidance:
        "Put the unit in the label. Allow partial or empty input while someone types, then validate the final number.",
      accessibility: "The arrow keys change the value by one `step`.",
      alternatives: {
        Slider: "an approximate value is enough",
        TextInput: "the digits are a code, such as a station number",
      },
      related: ["TextInput", "Slider"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("NumberInput", Example, defaults, ["onChange"]) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: numberEntry };
export const Disabled = { ...Playground, args: { ...Playground.args, disabled: true } };
