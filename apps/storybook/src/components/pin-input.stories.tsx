import type { Meta, StoryObj } from "@storybook/react-vite";

import { pin } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./pin-input";
export default {
  title: "Components/Inputs/PinInput",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "PinInput",
      Example,
      description: "Enter a short fixed-length code in separate cells.",
      guidance: "Say how many characters you expect. People can paste the whole code at once.",
      accessibility:
        "Name the group with an `InputLabel` and give each cell a name. An `InputWrapper` would give all cells the same ID. Backspace in an empty cell returns to the one before it.",
      tryIt: "Enter only sample codes here, because Actions logs what you type.",
      alternatives: {
        TextInput: "the code can have different lengths or people copy it from a page",
        PasswordInput: "people chose the secret themselves",
      },
      related: ["TextInput", "PasswordInput"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("PinInput", Example, defaults, ["onChange"]) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: pin };
export const Disabled = { ...Playground, args: { ...Playground.args, disabled: true } };
