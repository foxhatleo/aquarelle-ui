import { Checkbox, Group } from "@aquarelle-ui/react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { toggleChoice } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./checkbox";
export default {
  title: "Components/Inputs/Checkbox",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Checkbox",
      Example,
      description: "Opt into an independent choice.",
      guidance:
        "Use it for one choice that takes effect with the rest of the form. Set `indeterminate` on a checkbox that stands for a partly selected group, and say what the group includes.",
      accessibility: "Space toggles a focused checkbox.",
      alternatives: {
        Switch: "the change applies at once",
        CheckboxGroup: "several options answer the same question",
        Radio: "only one of the options can be chosen",
      },
      pair: {
        do: 'Write a positive statement, such as "Include the original photographs".',
        avoid: 'Making people check a box to say no, such as "Do not include photographs".',
      },
      related: ["CheckboxGroup", "Switch"],
    },
  },
} satisfies Meta;
// The event reports whether the choice is checked. Its value is what a form submits.
export const Playground = {
  ...story("Checkbox", Example, defaults, ["onChange"], { observe: ["value"] }),
} satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: toggleChoice };
export const Disabled = { ...Playground, args: { ...Playground.args, disabled: true } };
export const Mixed = { ...Playground, args: { ...Playground.args, indeterminate: true } };
export const CheckboxIndicator = {
  ...story(
    "Checkbox.Indicator",
    (props: Record<string, unknown>) => (
      <Checkbox.Card w="fit-content" aria-label="Coastal team">
        <Group gap="xs" wrap="nowrap">
          <Checkbox.Indicator {...props} /> Coastal team
        </Group>
      </Checkbox.Card>
    ),
    {},
    [],
  ),
  name: "Checkbox.Indicator",
  tags: ["!dev"],
};
export const CheckboxCard = {
  ...story(
    "Checkbox.Card",
    (props: Record<string, unknown>) => (
      <Checkbox.Card w="fit-content" aria-label="Coastal team" {...props}>
        <Group gap="xs" wrap="nowrap">
          <Checkbox.Indicator /> Coastal team
        </Group>
      </Checkbox.Card>
    ),
    {},
    ["onChange"],
    { observe: ["value"] },
  ),
  name: "Checkbox.Card",
  tags: ["!dev"],
};
