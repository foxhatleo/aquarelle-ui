import { ScrollArea, Stack, Text } from "@aquarelle-ui/react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./scroll-area";
export default {
  title: "Components/Layout/ScrollArea",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "ScrollArea",
      Example,
      description: "Keep a long list in a bounded area with a visible scroll affordance.",
      guidance: "Give the area a height only when the page cannot grow.",
      accessibility: "Give the viewport an accessible name and a tab stop, as in this example.",
      alternatives: { ScrollRegion: "wide content such as a table should scroll sideways" },
      related: ["ScrollRegion", "Container"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("ScrollArea", Example, defaults, ["onScrollPositionChange"]) } satisfies StoryObj;

export const ScrollAreaAutosize = {
  ...story(
    "ScrollArea.Autosize",
    (props: Record<string, unknown>) => (
      <ScrollArea.Autosize
        mah={100}
        viewportProps={{ tabIndex: 0, role: "region", "aria-label": "Lake records" }}
        {...props}
      >
        <Stack gap="xs">
          {Array.from({ length: 8 }, (_, i) => (
            <Text key={i}>Lake {i + 1}</Text>
          ))}
        </Stack>
      </ScrollArea.Autosize>
    ),
    {},
    [],
    // Mantine passes these two on to the element, which has no such events.
    { adapt: ({ onLeftReached: _left, onRightReached: _right, ...props }) => props },
  ),
  name: "ScrollArea.Autosize",
  tags: ["!dev"],
};
