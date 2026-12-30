import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, PaneReport, defaults } from "./table-of-contents";

export default {
  title: "Components/Navigation/TableOfContents",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "TableOfContents",
      Example,
      description: "Link to section headings and highlight the current location.",
      guidance:
        "Use the same stable IDs on headings and links. The highlight follows the reader through the page or the pane around the headings. A section chosen by its link stays highlighted until the reader scrolls. Supply `active` to decide yourself. Its props differ from the Mantine component of the same name.",
      alternatives: {
        NavLink: "the links lead to other pages",
        ReadingProgress: "readers only want to know how much is left",
      },
      related: ["Anchor", "ReadingProgress"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("TableOfContents", Example, defaults, ["onActiveChange"]) } satisfies StoryObj;
export const ScrollTracking = { render: () => <PaneReport /> } satisfies StoryObj;
export const LongLabels = {
  ...Playground,
  args: {
    ...Playground.args,
    items: [
      { id: "arrival", label: "Arrival" },
      { id: "calibration", label: "How the survey teams calibrated each staff gauge" },
      { id: "thresholds", label: "Water levels that close the lower footbridge" },
      { id: "later", label: "Next visit" },
    ],
  },
} satisfies StoryObj;
