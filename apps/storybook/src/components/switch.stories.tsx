import type { Meta, StoryObj } from "@storybook/react-vite";

import { toggleChoice } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./switch";
export default {
  title: "Components/Inputs/Switch",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Switch",
      Example,
      description: "Turn an immediately applied setting on or off.",
      guidance:
        "Use it for a setting that applies at once, without a button to save it. Say what the setting does nearby.",
      accessibility: "Keep the label the same in both states. The switch reports the state itself.",
      alternatives: {
        Checkbox: "the choice waits for the form to be submitted",
        SegmentedControl: "the two options need names of their own",
      },
      pair: {
        do: 'Name the setting, such as "Notify reviewers".',
        avoid: 'Changing the label with the state, such as "Notifications are off".',
      },
      related: ["SwitchGroup", "Checkbox"],
    },
  },
} satisfies Meta;
// The event reports whether the choice is checked. Its value is what a form submits.
export const Playground = {
  ...story("Switch", Example, defaults, ["onChange"], { observe: ["value"] }),
} satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: toggleChoice };
export const Disabled = { ...Playground, args: { ...Playground.args, disabled: true } };
