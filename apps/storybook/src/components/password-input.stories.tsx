import type { Meta, StoryObj } from "@storybook/react-vite";

import { showPassword } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./password-input";
export default {
  title: "Components/Inputs/PasswordInput",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "PasswordInput",
      Example,
      description: "Hide sensitive text while allowing a deliberate reveal.",
      guidance:
        "Choose the `autoComplete` hint that fits the form, such as `current-password` or `new-password`, so that password managers can help.",
      accessibility: "The provider names the button that reveals the text.",
      tryIt: "Use a made-up value, because Actions logs what you type.",
      alternatives: { PinInput: "the secret is a short code from a message" },
      related: ["TextInput", "PinInput"],
    },
  },
} satisfies Meta;
export const Playground = {
  ...story("PasswordInput", Example, defaults, ["onChange", "onVisibilityChange"]),
} satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: showPassword };
export const Disabled = { ...Playground, args: { ...Playground.args, disabled: true } };
