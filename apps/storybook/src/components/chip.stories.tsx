import type { Meta, StoryObj } from "@storybook/react-vite";

import { toggleChoice } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./chip";
export default {
  title: "Components/Inputs/Chip",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Chip",
      Example,
      description: "Toggle a compact filter.",
      guidance: "Use a short noun. Put chips with the same purpose in a `ChipGroup` with a visible label.",
      accessibility: "By itself a chip is a checkbox, so Space toggles it.",
      alternatives: {
        Badge: "the label cannot be turned on or off",
        Checkbox: "the choice needs a sentence to explain it",
      },
      related: ["ChipGroup", "Checkbox"],
    },
  },
} satisfies Meta;
// The event reports whether the choice is checked. Its value is what a form submits.
export const Playground = {
  ...story("Chip", Example, defaults, ["onChange"], { observe: ["value"] }),
} satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: toggleChoice };
