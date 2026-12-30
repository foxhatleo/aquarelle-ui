import { Anchor, Group, HoverCard, Text } from "@aquarelle-ui/react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { hover } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./hover-card";
export default {
  title: "Components/Overlays/HoverCard",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "HoverCard",
      Example,
      description: "Preview what is behind a link before someone follows it.",
      guidance:
        "Keep essential information on the linked page as well. The preview opens under a resting pointer and on keyboard focus, but a touch screen follows the link instead.",
      accessibility: "Leave out links and buttons, because Tab moves on to the next link of the page.",
      alternatives: {
        Popover: "people need to press something inside, or use it on a touch screen",
        Tooltip: "a few words are enough",
      },
      related: ["Popover", "Tooltip", "Anchor"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("HoverCard", Example, defaults, ["onOpen", "onClose"]) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: hover };

export const HoverCardDropdown = {
  ...story(
    "HoverCardDropdown",
    (props: Record<string, unknown>) => (
      <>
        <HoverCard>
          <HoverCard.Target>
            <Anchor href="#station">North Jetty</Anchor>
          </HoverCard.Target>
          <HoverCard.Dropdown {...props} />
        </HoverCard>
        <Text id="station" tabIndex={-1} mt="sm">
          North Jetty has readings at dawn and dusk.
        </Text>
      </>
    ),
    { children: "Sampled twice a day." },
    [],
  ),
  name: "HoverCardDropdown",
  tags: ["!dev"],
};
export const HoverCardTarget = {
  ...story(
    "HoverCardTarget",
    (props: Record<string, unknown>) => (
      <>
        <HoverCard>
          <HoverCard.Target {...props}>
            <Anchor href="#station">North Jetty</Anchor>
          </HoverCard.Target>
          <HoverCard.Dropdown>Sampled twice a day.</HoverCard.Dropdown>
        </HoverCard>
        <Text id="station" tabIndex={-1} mt="sm">
          North Jetty has readings at dawn and dusk.
        </Text>
      </>
    ),
    {},
    [],
  ),
  name: "HoverCardTarget",
  tags: ["!dev"],
};
export const HoverCardGroup = {
  ...story(
    "HoverCard.Group",
    (props: Record<string, unknown>) => (
      <>
        <HoverCard.Group {...props}>
          <Group>
            {["North Jetty", "Salt Marsh"].map((name, index) => (
              <HoverCard key={name}>
                <HoverCard.Target>
                  <Anchor href={"#station-" + index}>{name}</Anchor>
                </HoverCard.Target>
                <HoverCard.Dropdown>{index === 0 ? "Sampled twice a day." : "Sampled weekly."}</HoverCard.Dropdown>
              </HoverCard>
            ))}
          </Group>
        </HoverCard.Group>
        <Text id="station-0" tabIndex={-1} mt="sm">
          North Jetty has readings at dawn and dusk.
        </Text>
        <Text id="station-1" tabIndex={-1}>
          Salt Marsh is sampled each Friday.
        </Text>
      </>
    ),
    {},
    [],
  ),
  name: "HoverCard.Group",
  tags: ["!dev"],
};
