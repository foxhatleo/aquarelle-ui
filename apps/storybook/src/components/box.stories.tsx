import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { CustomRoot, Example, defaults } from "./box";

export default {
  title: "Components/Layout/Box",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Box",
      Example,

      description: "Choose the element and apply responsive style props without introducing another layout component.",
      guidance:
        "Choose an element for its meaning, and set padding, background and width with theme values. Check what disappears when you hide it at a breakpoint or change the color scheme.",
      alternatives: {
        Paper: "the region needs a surface and an edge",
        Stack: "you only need space between the children",
      },
      related: ["Stack", "Paper", "Flex"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Box", Example, defaults, []) } satisfies StoryObj;
export const Responsive = { ...Playground, args: { ...Playground.args, p: { base: "xs", sm: "xl" } } };

export const CustomElement = { render: () => <CustomRoot /> };
