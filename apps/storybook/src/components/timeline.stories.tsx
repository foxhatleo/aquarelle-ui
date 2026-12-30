import { Timeline } from "@aquarelle-ui/react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./timeline";
export default {
  title: "Components/Data display/Timeline",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Timeline",
      Example,
      description: "Show milestones in chronological order.",
      guidance:
        "Include a date and a meaningful label on each item. Set `active` to the index of the last one that has happened.",
      accessibility: "Say in words what is still planned, because the line shows it only in color.",
      alternatives: { Stepper: "people move through the steps themselves", List: "the items have no dates" },
      related: ["Stepper", "List"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Timeline", Example, defaults, []) } satisfies StoryObj;

export const TimelineItem = {
  ...story(
    "TimelineItem",
    (props: Record<string, unknown>) => (
      <Timeline>
        <Timeline.Item title="Reviewed" {...props} />
      </Timeline>
    ),
    { children: "21 June" },
    [],
  ),
  name: "TimelineItem",
  tags: ["!dev"],
};
