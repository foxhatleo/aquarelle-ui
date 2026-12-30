import type { Meta, StoryObj } from "@storybook/react-vite";

import { slide } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./range-slider";
export default {
  title: "Components/Inputs/RangeSlider",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "RangeSlider",
      Example,
      description: "Set lower and upper bounds on one scale.",
      guidance: "Show both values beside the track. Keep the handles apart when the range is narrow.",
      accessibility:
        "Name both thumbs. Arrow keys make small changes. Home and End move to the nearest allowed boundary without moving the other thumb.",
      alternatives: { Slider: "one value is enough", NumberInput: "people know the exact limits" },
      related: ["Slider", "NumberInput"],
    },
  },
} satisfies Meta;
export const Playground = {
  ...story("RangeSlider", Example, defaults, ["onChange", "onChangeEnd"], {
    // An editor for lists can remove one of the two ends.
    controls: { defaultValue: { control: false } },
  }),
} satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: slide };
export const Disabled = { ...Playground, args: { ...Playground.args, disabled: true } };
