import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./indicator";

export default {
  title: "Components/Data display/Indicator",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Indicator",
      Example,
      description: "Attach a count or mark to another element.",
      guidance: "The count stays attached to its child. Use `inline={false}` to mark a full-width container.",
      accessibility: "Name the count with its subject. A small dot alone cannot tell someone what changed.",
      alternatives: { Badge: "the label stands by itself" },
      related: ["Badge", "Avatar"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Indicator", Example, defaults, []) } satisfies StoryObj;
