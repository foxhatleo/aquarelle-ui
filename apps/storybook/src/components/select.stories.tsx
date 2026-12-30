import type { Meta, StoryObj } from "@storybook/react-vite";

import { chooseStation, noMatch } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./select";
export default {
  title: "Components/Inputs/Select",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Select",
      Example,
      description: "Choose one value from a known list.",
      guidance:
        "Keep option values stable when you translate labels. Set `searchable` for a long list, and `nothingFoundMessage` for a search without results.",
      accessibility: "Arrow keys move through the options and Enter chooses one.",
      alternatives: {
        NativeSelect: "the list is short and the picker of the device is enough",
        RadioGroup: "there are a few options worth reading side by side",
        AsyncChoice: "your server has to search for the options",
        Autocomplete: "people may enter a value that is not in the list",
        Menu: "each item runs an action",
      },
      pair: {
        do: 'Keep a visible label, and say what to do in the placeholder, such as "Choose a station".',
        avoid: "Using the placeholder as the label. It is gone once there is a value.",
      },
      related: ["MultiSelect", "Autocomplete", "AsyncChoice"],
    },
  },
} satisfies Meta;
export const Playground = {
  ...story("Select", Example, defaults, ["onChange", "onSearchChange", "onDropdownOpen", "onDropdownClose"]),
} satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: chooseStation };
export const Disabled = { ...Playground, args: { ...Playground.args, disabled: true } };

export const NoResults = { ...Playground, play: noMatch };
