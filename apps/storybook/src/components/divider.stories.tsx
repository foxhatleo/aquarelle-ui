import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./divider";

export default {
  title: "Components/Layout/Divider",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Divider",
      Example,
      description: "Separate related sections without adding a container.",
      guidance: "Try space alone first. Use a heading when the next section needs a name.",
      related: ["Stack", "Group"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Divider", Example, defaults, []) } satisfies StoryObj;
