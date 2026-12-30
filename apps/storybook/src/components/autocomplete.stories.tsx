import type { Meta, StoryObj } from "@storybook/react-vite";

import { typeField } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./autocomplete";
export default {
  title: "Components/Inputs/Autocomplete",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Autocomplete",
      Example,
      description: "Suggest familiar values and still accept free text.",
      guidance:
        "Suggest the values that people enter most often, and accept any other text. Say in the description that both are possible.",
      accessibility: "Arrow keys move through the suggestions, Enter takes one and Escape dismisses them.",
      alternatives: {
        Select: "a value outside the list is invalid",
        TagsInput: "people enter several values",
        AsyncChoice: "your server has to search for the matches",
      },
      related: ["Select", "TagsInput"],
    },
  },
} satisfies Meta;
export const Playground = {
  ...story("Autocomplete", Example, defaults, ["onChange", "onDropdownOpen", "onDropdownClose"]),
} satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: typeField };
export const Disabled = { ...Playground, args: { ...Playground.args, disabled: true } };
