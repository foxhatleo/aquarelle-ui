import type { Meta, StoryObj } from "@storybook/react-vite";

import { tag } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./tags-input";
export default {
  title: "Components/Inputs/TagsInput",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "TagsInput",
      Example,
      description: "Collect a list of free-form labels.",
      guidance: "Say in the description how to add a value, such as with Enter.",
      accessibility: "Backspace removes the last value when the field is empty.",
      alternatives: { MultiSelect: "values have to match an existing list", TextInput: "there is only one value" },
      related: ["MultiSelect", "Autocomplete"],
    },
  },
} satisfies Meta;
export const Playground = {
  ...story("TagsInput", Example, defaults, ["onChange", "onSearchChange", "onDropdownOpen", "onDropdownClose"]),
} satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: tag };
export const Disabled = { ...Playground, args: { ...Playground.args, disabled: true, defaultValue: [] } };
