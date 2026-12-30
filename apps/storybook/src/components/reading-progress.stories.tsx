import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults, FieldReport, PaneReport } from "./reading-progress";

export default {
  title: "Components/Typography and reading/ReadingProgress",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "ReadingProgress",
      Example,
      description: "Show how far a reader has moved through an article.",
      guidance:
        "Provide the ID of the article. It can scroll with the page, inside a pane or by itself. Omit `value` to follow the reader. The bar is not printed, but a sticky element around it is, so remove its background and padding in print.",
      tryIt: "Change `value` in Playground to see another percentage.",
      alternatives: {
        Progress: "the bar shows work, not a place in a text",
        TableOfContents: "readers want to know which section they are in",
      },
      related: ["Progress", "TableOfContents"],
    },
  },
} satisfies Meta;
// The event reports the measured scroll position, even beside a fixed value.
export const Playground = {
  ...story("ReadingProgress", Example, defaults, ["onChange"], { observe: ["value"] }),
} satisfies StoryObj;

export const ScrollTracking = {
  render: () => <FieldReport />,
} satisfies StoryObj;

export const PaneTracking = {
  render: () => <PaneReport />,
} satisfies StoryObj;
