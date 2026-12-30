import { Radio, Group, RadioGroup } from "@aquarelle-ui/react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { toggleChoice } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./radio";
export default {
  title: "Components/Inputs/Radio",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Radio",
      Example,
      description: "Select one member of a named set.",
      guidance: "Give options that exclude one another the same `name`.",
      accessibility: "Arrow keys move the choice within the set.",
      alternatives: {
        RadioGroup: "the options need one label or a shared error",
        Checkbox: "people can choose more than one",
      },
      related: ["RadioGroup", "Checkbox"],
    },
  },
} satisfies Meta;
// The event reports whether the choice is checked. Its value is what a form submits.
export const Playground = {
  ...story("Radio", Example, defaults, ["onChange"], { observe: ["value"] }),
} satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: toggleChoice };
export const Disabled = { ...Playground, args: { ...Playground.args, disabled: true } };
export const RadioCard = {
  ...story(
    "Radio.Card",
    (props: Record<string, unknown>) => (
      <RadioGroup label="Survey team" defaultValue="coast">
        <Group gap="sm">
          <Radio.Card value="coast" {...props}>
            <Group gap="xs" wrap="nowrap">
              <Radio.Indicator /> Coastal team
            </Group>
          </Radio.Card>
          <Radio.Card value="inland">
            <Group gap="xs" wrap="nowrap">
              <Radio.Indicator /> Inland team
            </Group>
          </Radio.Card>
        </Group>
      </RadioGroup>
    ),
    {},
    ["onChange"],
    { observe: ["value"] },
  ),
  name: "Radio.Card",
  tags: ["!dev"],
};
export const RadioIndicator = {
  ...story(
    "Radio.Indicator",
    (props: Record<string, unknown>) => (
      <RadioGroup label="Survey team" defaultValue="coast">
        <Group gap="sm">
          <Radio.Card value="coast">
            <Group gap="xs" wrap="nowrap">
              <Radio.Indicator {...props} /> Coastal team
            </Group>
          </Radio.Card>
          <Radio.Card value="inland">
            <Group gap="xs" wrap="nowrap">
              <Radio.Indicator /> Inland team
            </Group>
          </Radio.Card>
        </Group>
      </RadioGroup>
    ),
    {},
    [],
  ),
  name: "Radio.Indicator",
  tags: ["!dev"],
};
