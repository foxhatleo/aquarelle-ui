import type { Meta, StoryObj } from "@storybook/react-vite";

import { slide } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./slider";
export default {
  title: "Components/Inputs/Slider",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Slider",
      Example,
      description: "Choose one approximate position on a numeric scale.",
      guidance: "Show the current value. Offer a number field beside the slider when people need an exact one.",
      accessibility: "Give the thumb a name.",
      alternatives: {
        NumberInput: "people know the exact value",
        RangeSlider: "people set a lower and an upper limit",
        Rating: "the scale is a score of a few steps",
      },
      related: ["NumberInput", "RangeSlider"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Slider", Example, defaults, ["onChange", "onChangeEnd"]) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: slide };
export const Disabled = { ...Playground, args: { ...Playground.args, disabled: true } };
export const Marks = {
  ...Playground,
  args: {
    ...Playground.args,
    marks: [
      { value: 0, label: "0 cm" },
      { value: 25 },
      { value: 50, label: "50 cm" },
      { value: 75 },
      { value: 100, label: "100 cm" },
    ],
  },
};
