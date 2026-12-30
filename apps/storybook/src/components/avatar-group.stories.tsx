import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./avatar-group";

export default {
  title: "Components/Data display/AvatarGroup",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "AvatarGroup",
      Example,
      description: "Show the people associated with a record.",
      guidance: "Add a visible count when the group leaves people out.",
      accessibility: "Keep every name accessible when images overlap.",
      related: ["Avatar", "Group"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("AvatarGroup", Example, defaults, []) } satisfies StoryObj;
