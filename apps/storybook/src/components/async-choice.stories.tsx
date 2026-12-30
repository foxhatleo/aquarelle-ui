import type { Meta, StoryObj } from "@storybook/react-vite";

import { asyncChoice, retryChoice } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./async-choice";
export default {
  title: "Components/Inputs/AsyncChoice",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "AsyncChoice",
      Example,
      description: "Find one choice using an asynchronous lookup.",
      guidance:
        "Use it when your server holds the list. The request waits until typing pauses, and `signal` stops one that is no longer needed. Pass the first results as `defaultChoices`, such as from the server, to show them at once. `load` then waits for a search term. Supply `getChoiceLabel` for a selection outside the results. A form submits the value, not the label.",
      tryIt:
        "Select East Pier, then filter it out. The label stays visible while the form keeps the ID. Search for North Jetty to see a failed request.",
      alternatives: {
        Select: "the whole list is already on the page",
        Autocomplete: "people may enter a value that is not in the list",
        Combobox: "the options need custom content in a list that opens over the page",
      },
      related: ["Select", "Autocomplete"],
    },
  },
} satisfies Meta;
export const Playground = {
  ...story("AsyncChoice", Example, defaults, ["onChange", "onQueryChange"]),
} satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: asyncChoice };
export const NoResults = { ...Playground, args: { ...Playground.args, defaultQuery: "Bay" } };
export const Invalid = { ...Playground, args: { ...Playground.args, error: "Select a station." } };
export const Limited = { ...Playground, args: { ...Playground.args, limit: 1, defaultValue: "North Jetty" } };
export const Required = {
  ...Playground,
  args: { ...Playground.args, required: true, description: "The nearest station to the site." },
};
export const Disabled = { ...Playground, args: { ...Playground.args, defaultValue: "EP-02", disabled: true } };
export const Failure = { ...Playground, args: { ...Playground.args, defaultQuery: "North Jetty" } };

export const Recovery = { ...Failure, play: retryChoice };
