import type { Meta, StoryObj } from "@storybook/react-vite";

import { disclose } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./disclosure";
export default {
  title: "Components/Data display/Disclosure",
  id: "components-motion-disclosure",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Disclosure",
      Example,
      description: "Reveal supplementary content with a labeled button.",
      guidance: "Keep the label the same in both states, and make it say what is inside.",
      accessibility: "Closing moves focus from hidden content back to the button.",
      alternatives: {
        Accordion: "several sections follow one another",
        Spoiler: "the first lines should stay visible",
        Reveal: "another control already owns the state",
      },
      related: ["Reveal", "Accordion"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Disclosure", Example, defaults, ["onExpandedChange"]) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: disclose };
