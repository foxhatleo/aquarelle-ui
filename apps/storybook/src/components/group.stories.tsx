import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./group";

export default {
  title: "Components/Layout/Group",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Group",
      Example,
      description: "Arrange related actions on one line with wrapping.",
      guidance: "Put the primary action last. Items wrap when the row is full.",
      alternatives: {
        ButtonGroup: "the actions belong together and share their edges",
        Flex: "the direction changes with the width",
        SimpleGrid: "the items should line up in columns",
      },
      related: ["Stack", "Flex"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Group", Example, defaults, []) } satisfies StoryObj;
