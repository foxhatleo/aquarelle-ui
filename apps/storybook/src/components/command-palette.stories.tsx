import type { Meta, StoryObj } from "@storybook/react-vite";

import { command } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./command-palette";
export default {
  title: "Components/Navigation/CommandPalette",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "CommandPalette",
      Example,
      description: "Find and run a command from the keyboard.",
      guidance:
        "Enable the global shortcut only once per application. Start each label with a verb, and include synonyms in `keywords`.",
      accessibility: "Typing filters the list, arrow keys move, Enter runs a command and Escape cancels.",
      alternatives: {
        Menu: "the actions belong to one record or button",
        AsyncChoice: "people search for a value, not an action",
      },
      related: ["Menu", "Modal", "AsyncChoice"],
    },
  },
} satisfies Meta;
export const Playground = {
  ...story("CommandPalette", Example, defaults, ["onQueryChange", "onOpenedChange", "onClose"]),
} satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: command };
export const NoResults = { ...Playground, args: { ...Playground.args, defaultQuery: "offline" } };
