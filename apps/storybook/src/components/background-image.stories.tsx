import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./background-image";

export default {
  title: "Components/Layout/BackgroundImage",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "BackgroundImage",
      Example,
      description: "Add a decorative backdrop to a region.",
      guidance: "Use it for decoration only. Check contrast when content overlaps the image.",
      accessibility: "Keep required information in text, or in an image with alternate text.",
      alternatives: { Image: "the picture itself tells the reader something" },
      related: ["AspectRatio", "Figure"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("BackgroundImage", Example, defaults, []) } satisfies StoryObj;
