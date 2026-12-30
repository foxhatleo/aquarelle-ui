import type { Meta, StoryObj } from "@storybook/react-vite";

import { chooseNative } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./native-select";

export default {
  title: "Components/Inputs/NativeSelect",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "NativeSelect",
      Example,
      description: "Choose one value with the list that belongs to the device.",
      guidance:
        "A good fit for short lists on touch screens and for forms that must work before scripts load. The browser draws the open list.",
      alternatives: {
        Select: "people need a search, a way to clear or custom options",
        SegmentedControl: "two to five short options fit in a row",
      },
      related: ["Select", "RadioGroup", "SegmentedControl"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("NativeSelect", Example, defaults, ["onChange"]) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: chooseNative };
export const Disabled = { ...Playground, args: { ...Playground.args, disabled: true } };
export const Invalid = {
  ...Playground,
  args: { ...Playground.args, error: <bdi>Choose the station you visited.</bdi> },
};
