import { Accordion } from "@aquarelle-ui/react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { accordion } from "../catalog/interactions";
import { matchMultiple, story } from "../catalog/playground";
import { Example, defaults } from "./accordion";
export default {
  title: "Components/Data display/Accordion",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Accordion",
      Example,
      description: "Reveal related sections while keeping their headings visible.",
      guidance:
        "Pair each control and panel within an item, and give each item a stable `value`. Set `order` to the heading level that fits the page.",
      accessibility: "Arrow keys move between the headings. Enter and Space open or close a section.",
      alternatives: {
        Disclosure: "there is only one section to open",
        Tabs: "people compare sections of equal weight and need one at a time",
      },
      related: ["Disclosure", "Tabs"],
    },
  },
} satisfies Meta;
export const Playground = {
  ...story("Accordion", Example, defaults, ["onChange"], { adapt: matchMultiple }),
} satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: accordion };

export const AccordionItem = {
  ...story(
    "AccordionItem",
    (props: Record<string, unknown>) => (
      <Accordion variant="separated" defaultValue="depth">
        <Accordion.Item value="depth" {...props}>
          <Accordion.Control>Depth</Accordion.Control>
          <Accordion.Panel>
            <bdi>16 cm</bdi>
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item value="temperature">
          <Accordion.Control>Temperature</Accordion.Control>
          <Accordion.Panel>14 °C</Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    ),
    {},
    [],
  ),
  name: "AccordionItem",
  tags: ["!dev"],
};
export const AccordionControl = {
  ...story(
    "AccordionControl",
    (props: Record<string, unknown>) => (
      <Accordion defaultValue="depth">
        <Accordion.Item value="depth">
          <Accordion.Control {...props} />
          <Accordion.Panel>
            <bdi>16 cm</bdi>
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    ),
    { children: "How deep is the water at North Jetty?" },
    [],
  ),
  name: "AccordionControl",
  tags: ["!dev"],
};
export const AccordionPanel = {
  ...story(
    "AccordionPanel",
    (props: Record<string, unknown>) => (
      <Accordion defaultValue="depth">
        <Accordion.Item value="depth">
          <Accordion.Control>Depth</Accordion.Control>
          <Accordion.Panel {...props} />
        </Accordion.Item>
      </Accordion>
    ),
    { children: "The gauge read 16 cm at 06:00. The log records depth from the pier marker." },
    [],
  ),
  name: "AccordionPanel",
  tags: ["!dev"],
};
export const AccordionChevron = {
  ...story(
    "Accordion.Chevron",
    (props: Record<string, unknown>) => (
      <Accordion chevronPosition="left" defaultValue="depth">
        <Accordion.Item value="depth">
          <Accordion.Control chevron={<Accordion.Chevron {...props} />}>Depth</Accordion.Control>
          <Accordion.Panel>
            <bdi>16 cm</bdi>
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    ),
    {},
    [],
  ),
  name: "Accordion.Chevron",
  tags: ["!dev"],
};
