import type { Meta, StoryObj } from "@storybook/react-vite";

import { expandReport } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./spoiler";
export default {
  title: "Components/Data display/Spoiler",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Spoiler",
      Example,
      description: "Let readers expand a long passage in place.",
      guidance:
        "Choose action labels that say what will be shown. Keep critical errors and instructions outside the collapsed region. A closed spoiler ends with the last whole line within `maxHeight`, which fades out.",
      alternatives: {
        Disclosure: "nothing should show until people ask",
        Accordion: "there are several sections with headings",
      },
      related: ["Accordion", "Disclosure"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Spoiler", Example, defaults, ["onExpandedChange"]) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: expandReport };
