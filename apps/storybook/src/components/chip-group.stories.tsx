import type { Meta, StoryObj } from "@storybook/react-vite";

import { toggleChoice } from "../catalog/interactions";
import { matchMultiple, story } from "../catalog/playground";
import { Example, defaults } from "./chip-group";
export default {
  title: "Components/Inputs/ChipGroup",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "ChipGroup",
      Example,
      description: "Filter a small collection by one or several tags.",
      guidance:
        "Give each chip a distinct value. Set `multiple` and pass an array for several choices, or pass one value for a single choice.",
      accessibility:
        "Name the group with a visible label. `InputWrapper` with a `div` as its `labelElement` gives it the look of a field label, as in this example.",
      alternatives: {
        SegmentedControl: "exactly one of a few views is always selected",
        CheckboxGroup: "the options need longer labels or an error",
        MultiSelect: "there are more tags than fit in two rows",
      },
      related: ["Chip", "SegmentedControl"],
    },
  },
} satisfies Meta;
export const Playground = {
  ...story("ChipGroup", Example, defaults, ["onChange"], { adapt: matchMultiple }),
} satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: toggleChoice };
