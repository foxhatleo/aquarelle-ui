import { ActionIcon, Group, Paper, Tooltip } from "@aquarelle-ui/react";
import { MinusIcon, PlusIcon } from "@phosphor-icons/react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { hint } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./tooltip";
export default {
  title: "Components/Overlays/Tooltip",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Tooltip",
      Example,
      description: "Explain a compact label on focus or hover.",
      guidance:
        "Use a single focusable child that accepts a ref. Wrap the hints of a toolbar in `Tooltip.Group`, so only the first one waits before it opens.",
      accessibility:
        "Give the child an accessible name that does not depend on the hint. A touch screen does not show it, so leave out anything people need.",
      alternatives: {
        Popover: "the content has links or controls",
        HoverCard: "the hint previews the page behind a link",
        Input: "a field needs help that stays visible",
      },
      pair: {
        do: "Add something people can do without, such as the full name of a unit.",
        avoid: "Hiding the only instruction for a field. Put it in the description of the field.",
      },
      related: ["HoverCard", "Popover", "ActionIcon"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Tooltip", Example, defaults, []) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: hint };

export const TooltipFloating = {
  ...story(
    "Tooltip.Floating",
    (props: Record<string, unknown>) => (
      <Tooltip.Floating position="bottom" offset={28} label="Mean sea level" {...props}>
        <Paper withBorder w="fit-content">
          Elevation 3 m
        </Paper>
      </Tooltip.Floating>
    ),
    {},
    [],
  ),
  name: "Tooltip.Floating",
  tags: ["!dev"],
};
function ZoomTools(props: Record<string, unknown>) {
  const [zoom, setZoom] = useState(100);
  const tools = [
    { name: "Zoom out", Icon: MinusIcon, change: -10, limit: 50 },
    { name: "Zoom in", Icon: PlusIcon, change: 10, limit: 200 },
  ];
  return (
    <Group gap="xs">
      <Tooltip.Group {...props}>
        {tools.map(({ name, Icon, change, limit }) => (
          <Tooltip label={name} key={name}>
            <ActionIcon
              variant="default"
              aria-label={name}
              aria-disabled={zoom === limit}
              data-disabled={zoom === limit}
              onClick={() => {
                if (zoom !== limit) setZoom(zoom + change);
              }}
            >
              <Icon weight="bold" />
            </ActionIcon>
          </Tooltip>
        ))}
      </Tooltip.Group>
      <output className="aq-tabular">
        <bdi>Zoom {zoom}%</bdi>
      </output>
    </Group>
  );
}
export const TooltipGroup = {
  ...story("Tooltip.Group", ZoomTools, {}, []),
  name: "Tooltip.Group",
  tags: ["!dev"],
};
