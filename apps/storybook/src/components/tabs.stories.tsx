import { Stack, Tabs, Text } from "@aquarelle-ui/react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { switchTab } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./tabs";

export default {
  title: "Components/Navigation/Tabs",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Tabs",
      Example,

      description: "Switch between related panels without navigating away from the current task.",
      guidance:
        "Pair each tab with a panel of the same `value`. Keep labels short, and leave out anything that people must see to continue.",
      accessibility:
        "Give the list a name. Arrow keys move between horizontal tabs, and their direction reverses in right-to-left text.",
      alternatives: {
        SegmentedControl: "the choice changes how one view looks",
        Accordion: "people open several sections at once",
        NavLink: "each choice is a page with its own address",
        Stepper: "the parts have a fixed order",
      },
      related: ["SegmentedControl", "Accordion", "NavLink"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Tabs", Example, defaults, ["onChange"]) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: switchTab };
export const Vertical = {
  ...story(
    "Tabs",
    (props: Record<string, unknown>) => (
      <Tabs defaultValue="notes" {...props}>
        <Tabs.List aria-label="Collection">
          <Tabs.Tab value="notes">Notes</Tabs.Tab>
          <Tabs.Tab value="media">Photographs and drawings</Tabs.Tab>
          <Tabs.Tab value="readings">Readings</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="notes">
          <bdi>12 observations, 2 awaiting review.</bdi>
        </Tabs.Panel>
        <Tabs.Panel value="media">
          <bdi>No photographs uploaded.</bdi>
        </Tabs.Panel>
        <Tabs.Panel value="readings">
          <bdi>Depth and temperature at low water.</bdi>
        </Tabs.Panel>
      </Tabs>
    ),
    { orientation: "vertical" },
    ["onChange"],
  ),
};
export const TabsList = {
  ...story(
    "TabsList",
    (props: Record<string, unknown>) => (
      <Tabs defaultValue="notes">
        <Tabs.List aria-label="Collection" grow {...props}>
          <Tabs.Tab value="notes">Notes</Tabs.Tab>
          <Tabs.Tab value="media">Photos</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="notes">12 observations, 2 awaiting review.</Tabs.Panel>
        <Tabs.Panel value="media">No photographs uploaded.</Tabs.Panel>
      </Tabs>
    ),
    {},
    [],
  ),
  name: "TabsList",
  tags: ["!dev"],
};
export const TabsPanel = {
  ...story(
    "TabsPanel",
    (props: Record<string, unknown>) => (
      <Tabs defaultValue="notes">
        <Tabs.List aria-label="Collection">
          <Tabs.Tab value="notes">Notes</Tabs.Tab>
          <Tabs.Tab value="media">Photos</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="notes" {...props}>
          <Stack gap="xs" p="md" bg="surface">
            <Text fw={600}>North Jetty</Text>
            <Text>{String(props.children)}</Text>
          </Stack>
        </Tabs.Panel>
        <Tabs.Panel value="media">No photographs uploaded.</Tabs.Panel>
      </Tabs>
    ),
    { children: "12 observations, 2 awaiting review." },
    [],
  ),
  name: "TabsPanel",
  tags: ["!dev"],
};
export const TabsTab = {
  ...story(
    "TabsTab",
    (props: Record<string, unknown>) => (
      <Tabs defaultValue="notes">
        <Tabs.List aria-label="Collection">
          <Tabs.Tab value="notes" {...props} />
          <Tabs.Tab value="drafts" disabled>
            Drafts
          </Tabs.Tab>
          <Tabs.Tab value="media">Photos</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="notes">
          Move to Photos with an arrow key. Keyboard navigation skips the disabled Drafts tab.
        </Tabs.Panel>
        <Tabs.Panel value="drafts">No drafts.</Tabs.Panel>
        <Tabs.Panel value="media">No photographs uploaded.</Tabs.Panel>
      </Tabs>
    ),
    { children: "Notes" },
    ["onClick"],
  ),
  name: "TabsTab",
  tags: ["!dev"],
};
