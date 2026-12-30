import type { Meta, StoryObj } from "@storybook/react-vite";

import { chooseMany, noMatch } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./multi-select";
export default {
  title: "Components/Inputs/MultiSelect",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "MultiSelect",
      Example,
      description: "Choose several values from a fixed list.",
      guidance: "Use an empty list for no selection.",
      accessibility: "Backspace removes the last value when the search is empty.",
      alternatives: {
        CheckboxGroup: "there are only a few options",
        TagsInput: "people name the values themselves",
        Select: "one value is enough",
      },
      related: ["Select", "TagsInput", "CheckboxGroup"],
    },
  },
} satisfies Meta;
export const Playground = {
  ...story("MultiSelect", Example, defaults, ["onChange", "onSearchChange", "onDropdownOpen", "onDropdownClose"]),
} satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: chooseMany };
export const NoResults = {
  ...Playground,
  args: { ...Playground.args, defaultValue: [], searchable: true, nothingFoundMessage: "No matching station" },
  play: noMatch,
};
export const Disabled = { ...Playground, args: { ...Playground.args, disabled: true, defaultValue: [] } };
