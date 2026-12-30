import type { Meta, StoryObj } from "@storybook/react-vite";

import { activate } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./unstyled-button";
export default {
  title: "Components/Actions/UnstyledButton",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "UnstyledButton",
      Example,
      description: "A button without any look, for tiles and other controls that you design yourself.",
      guidance:
        "Give it an edge or a fill, so that people can tell it can be pressed, and change the fill on hover and press. Make it at least 44 pixels high for touch. Put only text and icons inside, never a link, a field or another button.",
      accessibility:
        "The focus ring, Enter and Space already work. Screen readers read all the text inside as the name, so keep it short.",
      alternatives: { Button: "one of its variants fits", Anchor: "the press takes people to another place" },
      related: ["Button", "Anchor", "Card"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("UnstyledButton", Example, defaults, ["onClick"]) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: activate };
