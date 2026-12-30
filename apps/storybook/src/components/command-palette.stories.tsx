import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { command } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./command-palette";
import { Example as RankedCommands } from "./command-palette-ranked";

export default {
  title: "Components/Navigation/CommandPalette",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "CommandPalette",
      Example,
      description: "Find and run a command from the keyboard.",
      guidance:
        "Enable the global shortcut only once per application. Start each label with a verb, and include synonyms in `keywords`. If your search ranks results, pass `filter={false}` to keep them in order and `pending` while they load.",
      accessibility:
        "Typing filters the list, arrow keys move, Enter runs a command and Escape cancels. While results load you can keep typing, but commands are disabled.",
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
export const RankedResults = { render: () => <RankedCommands /> } satisfies StoryObj;
export const Activate = {
  ...RankedResults,
  tags: ["!dev"],
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Search field notes" }));
    const dialog = within(document.body);
    const field = await dialog.findByRole("combobox");
    await userEvent.type(field, "offline");
    await expect(await dialog.findByText("Search failed. Change your query to retry.")).toBeVisible();
    await userEvent.clear(field);
    await userEvent.type(field, "estuary");
    await expect(await dialog.findByRole("option", { name: "Open Station 4" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await userEvent.keyboard("{Enter}");
    await expect(await canvas.findByText("Estuary salinity fell after the rain.")).toBeVisible();
  },
} satisfies StoryObj;
