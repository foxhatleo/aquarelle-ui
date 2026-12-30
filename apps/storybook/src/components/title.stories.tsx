import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./title";

export default {
  title: "Components/Typography and reading/Title",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Title",
      Example,
      description: "Give a section a name and place it in the document outline.",
      guidance: "Choose the heading level from its parent section. Change the visual size separately when needed.",
      alternatives: {
        Text: "the words only look like a heading",
        PageHeader: "the title of a page has a summary or actions",
      },
      related: ["Text", "PageHeader"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Title", Example, defaults, []) } satisfies StoryObj;
