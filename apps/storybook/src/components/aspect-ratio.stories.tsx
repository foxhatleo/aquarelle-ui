import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./aspect-ratio";

export default {
  title: "Components/Layout/AspectRatio",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "AspectRatio",
      Example,
      description: "Reserve predictable space for a map or photograph.",
      guidance: "Set the width-to-height ratio before media loads. Provide alternate text for informative images.",
      related: ["BackgroundImage", "Figure"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("AspectRatio", Example, defaults, []) } satisfies StoryObj;
