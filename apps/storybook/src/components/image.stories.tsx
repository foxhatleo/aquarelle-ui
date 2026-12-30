import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./image";

export default {
  title: "Components/Data display/Image",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Image",
      Example,
      description: "Show a picture that fits its container.",
      guidance:
        'Describe the picture in `alt`, or pass `alt=""` when nearby text already does. The image fills the width it is given, so set `w` or place it in `AspectRatio` to reserve space while it loads. Set `fallbackSrc` for sources that can fail.',
      alternatives: {
        Figure: "the picture needs a caption or a credit",
        BackgroundImage: "the picture is only decoration",
      },
      related: ["Figure", "AspectRatio", "BackgroundImage"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Image", Example, defaults, []) } satisfies StoryObj;
export const Fallback = {
  ...Playground,
  args: {
    ...Playground.args,
    src: "",
    fallbackSrc: "./aquarelle.svg",
    p: "sm",
    bg: "surface-raised",
  },
};
