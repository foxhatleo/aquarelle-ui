import { Button, Group, Paper, Popover, Text } from "@aquarelle-ui/react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { popover } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./popover";
export default {
  title: "Components/Overlays/Popover",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Popover",
      Example,
      description: "Open contextual details beside a trigger.",
      guidance: "Open it from a button, and keep it to one short topic.",
      accessibility: "Escape closes the panel and returns focus to the button.",
      alternatives: {
        Menu: "the panel is a list of actions",
        Tooltip: "a few words explain the control",
        Modal: "the task has to block the rest of the page",
      },
      related: ["Menu", "Modal", "HoverCard"],
    },
  },
} satisfies Meta;
export const Playground = {
  ...story("Popover", Example, defaults, ["onOpen", "onClose", "onChange"]),
} satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: popover };

export const PopoverDropdown = {
  ...story(
    "PopoverDropdown",
    (props: Record<string, unknown>) => (
      <Popover>
        <Popover.Target>
          <Button>Station details</Button>
        </Popover.Target>
        <Popover.Dropdown {...props} />
      </Popover>
    ),
    { children: "Sampled twice a day." },
    [],
  ),
  name: "PopoverDropdown",
  tags: ["!dev"],
};
export const PopoverTarget = {
  ...story(
    "PopoverTarget",
    (props: Record<string, unknown>) => (
      <Popover>
        <Popover.Target {...props}>
          <Button>Station details</Button>
        </Popover.Target>
        <Popover.Dropdown>Sampled twice a day.</Popover.Dropdown>
      </Popover>
    ),
    {},
    [],
  ),
  name: "PopoverTarget",
  tags: ["!dev"],
};
export const PopoverContextMenu = {
  ...story(
    "Popover.ContextMenu",
    (props: Record<string, unknown>) => (
      <Popover>
        <Popover.ContextMenu {...props}>
          <Paper withBorder>
            <Group>
              <Text>Harbour station</Text>
              <Popover>
                <Popover.Target>
                  <Button variant="default">Show details</Button>
                </Popover.Target>
                <Popover.Dropdown>Sampled twice a day.</Popover.Dropdown>
              </Popover>
            </Group>
          </Paper>
        </Popover.ContextMenu>
        <Popover.Dropdown>Sampled twice a day.</Popover.Dropdown>
      </Popover>
    ),
    {},
    [],
  ),
  name: "Popover.ContextMenu",
  tags: ["!dev"],
};
