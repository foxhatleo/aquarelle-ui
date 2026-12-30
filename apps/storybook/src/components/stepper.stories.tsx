import { Stepper } from "@aquarelle-ui/react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { step } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./stepper";
export default {
  title: "Components/Navigation/Stepper",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Stepper",
      Example,
      description: "Show progress through a sequence of related steps.",
      guidance:
        "`active` starts at zero. Set it to the number of steps to show the completed content. Let people open only the steps whose requirements are met.",
      alternatives: {
        Tabs: "people can open the parts in any order",
        Progress: "nobody has to act between the steps",
        Timeline: "the steps are events in the past",
      },
      related: ["Progress", "Tabs"],
    },
  },
} satisfies Meta;
export const Playground = {
  ...story("Stepper", Example, defaults, ["onStepClick", "onActiveChange"]),
} satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: step };
export const Complete = { ...Playground, args: { ...Playground.args, active: 2 } };
/** On a screen narrower than 480px, the row becomes a column. */
export const Horizontal = {
  ...story(
    "Stepper",
    (props: Record<string, unknown>) => (
      <Stepper defaultActive={1} {...props}>
        <Stepper.Step label="Collect" description="Station details" />
        <Stepper.Step label="Review" description="Names and dates" />
        <Stepper.Step label="Publish" description="Share with the team" />
      </Stepper>
    ),
    {},
    ["onStepClick", "onActiveChange"],
  ),
};
export const StepperStep = {
  ...story(
    "StepperStep",
    (props: Record<string, unknown>) => (
      <Stepper active={0} orientation="vertical">
        <Stepper.Step {...props} />
      </Stepper>
    ),
    { children: "Enter station details", label: "Collect" },
    [],
  ),
  name: "StepperStep",
  tags: ["!dev"],
};
export const StepperCompleted = {
  ...story(
    "StepperCompleted",
    (props: Record<string, unknown>) => (
      <Stepper active={1} orientation="vertical">
        <Stepper.Step label="Collect" />
        <Stepper.Completed {...props}>{String(props.children)}</Stepper.Completed>
      </Stepper>
    ),
    { children: "Survey ready" },
    [],
  ),
  name: "StepperCompleted",
  tags: ["!dev"],
};
