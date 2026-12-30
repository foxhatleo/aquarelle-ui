import type { Meta, StoryObj } from "@storybook/react-vite";

import { switchFile } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./code-tabs";
export default {
  title: "Components/Code/CodeTabs",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "CodeTabs",
      Example,
      description: "Let readers switch between files in one compact example.",
      guidance:
        "Use unique filenames as tab values, and label the set. Name the `language` of each file to color it. When you control the selection, update it if a file is removed.",
      accessibility: "Arrow keys change files.",
      alternatives: { CodeBlock: "there is only one file" },
      related: ["CodeBlock", "Tabs"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("CodeTabs", Example, defaults, ["onChange"]) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: switchFile };
