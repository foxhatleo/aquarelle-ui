import { TextInput } from "@aquarelle-ui/react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { gallery, sizes } from "../catalog/gallery";
import { typeField } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./text-input";
export default {
  title: "Components/Inputs/TextInput",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "TextInput",
      Example,
      Gallery: gallery(
        (look, value) => <TextInput w={140} aria-label={"Station, " + value} placeholder="e.g. Harbor" {...look} />,
        { variant: ["default", "filled", "unstyled"], size: sizes },
      ),
      description: "Collect one line of text with a persistent label.",
      guidance:
        "Explain the format before people type, and name the correction in the error. Use `readOnly` when a value should stay selectable.",
      alternatives: {
        Textarea: "the answer can take more than one line",
        NumberInput: "the value is a quantity",
        Autocomplete: "you can suggest familiar values",
      },
      pair: {
        do: 'Say how to fix a mistake, such as "Start the reference with NW".',
        avoid: 'Saying only that there is one, such as "Invalid input".',
      },
      related: ["Textarea", "NumberInput"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("TextInput", Example, defaults, ["onChange"]) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: typeField };
export const Disabled = { ...Playground, args: { ...Playground.args, disabled: true } };
export const Invalid = {
  ...Playground,
  args: {
    ...Playground.args,
    label: "Station reference",
    description: "Use the reference on the marker.",
    placeholder: "e.g. NW-034",
    classNames: { input: "aq-identifier" },
    defaultValue: "N-1",
    error: "Enter a reference beginning with NW.",
  },
};
export const ReadOnly = {
  ...Playground,
  args: {
    ...Playground.args,
    defaultValue: "East Pier",
    readOnly: true,
    required: false,
    description: "Read only. Select the name to copy it.",
  },
};
