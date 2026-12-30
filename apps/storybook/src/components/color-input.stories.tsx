import type { Meta, StoryObj } from "@storybook/react-vite";

import { mixColor, openColors } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./color-input";
export default {
  title: "Components/Inputs/ColorInput",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "ColorInput",
      Example,
      description: "Pick a color visually or enter its exact value.",
      guidance:
        "Describe what the color changes, and check the resulting contrast in both schemes. Open color picker leads to a dialog with number fields, for people who match a color exactly. Set `withPickerDialog` to false where a rough choice is enough, and offer `swatches` where most people want one of a few colors.",
      accessibility:
        "People can type a value instead of dragging in the picker. Tab leads from the field to Open color picker. In the dialog the arrow keys move the area and the sliders by one step, and by ten with Shift. Escape and Cancel leave the color as it was, and focus returns to the field.",
      tryIt: "Choose the field, then Open color picker. The field changes once, when you press Use color.",
      alternatives: { Select: "only a few named colors are allowed" },
      related: ["Select", "TextInput"],
    },
  },
} satisfies Meta;
export const Playground = {
  ...story("ColorInput", Example, defaults, ["onChange", "onDropdownChange"]),
} satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: mixColor };
export const Open = { ...Playground, args: { ...Playground.args, format: "hexa", defaultDropdownOpened: true } };
const blue = { ...Playground.args, defaultValue: "#225588" };
const swatches = ["#c0392b", "#d9a441", "#1f7a5c", "#225588", "#8e44ad"];
/** The dialog for an exact color. */
export const Dialog = { ...Playground, args: blue, play: openColors };
export const DialogWithOpacity = {
  ...Dialog,
  args: { ...blue, format: "rgba", defaultValue: "rgba(34, 85, 136, 0.6)" },
};
export const DialogWithSwatches = { ...Dialog, args: { ...blue, swatches } };
/** Only the small picker, for a rough choice. */
export const WithoutDialog = {
  ...Playground,
  args: { ...blue, swatches, withPickerDialog: false, defaultDropdownOpened: true },
};
export const Disabled = { ...Playground, args: { ...Playground.args, disabled: true } };
