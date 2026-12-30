import type { Meta, StoryObj } from "@storybook/react-vite";

import { rate } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./rating";
export default {
  title: "Components/Inputs/Rating",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Rating",
      Example,
      description: "Choose a discrete score.",
      guidance: "Explain what the score is about in the label.",
      accessibility:
        "Name the group with a label in `InputWrapper`, as in this example, and give each symbol a spoken value. In read-only mode, include the score as text.",
      alternatives: {
        Slider: "the scale has more than about seven steps",
        RadioGroup: "each choice has a meaning of its own",
      },
      related: ["Slider", "RadioGroup"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Rating", Example, defaults, ["onChange"]) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: rate };
