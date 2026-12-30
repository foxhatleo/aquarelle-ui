import { Button, Progress, Stack } from "@aquarelle-ui/react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { countFiles } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./progress";
export default {
  title: "Components/Feedback/Progress",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Progress",
      Example,
      description: "Show along a track how far a task has come.",
      guidance:
        "Say in words what is counted, beside the bar. Set `indeterminate` until the total is known, and the bar then moves on to its value. Use `Progress.Root` and `Progress.Section` to show several related shares. A label needs a value, so it stays away until there is one.",
      accessibility:
        "Give the progress bar a name. While `indeterminate` is set, screen readers get the bar without a value. With reduced motion its piece pulses in one place.",
      alternatives: {
        Loader: "there is only a small spot, such as a button",
        Stepper: "people move through named steps",
        RingProgress: "one share stands for a whole card or dashboard tile",
      },
      related: ["RingProgress", "Loader"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Progress", Example, defaults, []) } satisfies StoryObj;
export const Indeterminate = { ...Playground, args: { ...Playground.args, indeterminate: true } };

function CountedLater(props: Parameters<typeof Example>[0]) {
  const [known, count] = useState(false);
  return (
    <Stack>
      <Example {...props} indeterminate={!known} />
      <Button variant="default" onClick={() => count(!known)} style={{ alignSelf: "start" }}>
        {known ? "Start again" : "Count the files"}
      </Button>
    </Stack>
  );
}
export const UnknownToKnown = {
  ...story("Progress", CountedLater, defaults, []),
  name: "Unknown to known",
} satisfies StoryObj;
export const Interaction = { ...UnknownToKnown, name: "Interaction", tags: ["!dev"], play: countFiles };

export const ProgressLabel = {
  ...story(
    "ProgressLabel",
    (props: Record<string, unknown>) => (
      <Progress.Root size={32}>
        <Progress.Section value={62} aria-label="Imported">
          <Progress.Label {...props} />
        </Progress.Section>
      </Progress.Root>
    ),
    { children: "62%" },
    [],
  ),
  name: "ProgressLabel",
  tags: ["!dev"],
};
export const ProgressRoot = {
  ...story(
    "ProgressRoot",
    (props: Record<string, unknown>) => (
      <Progress.Root size={32} {...props}>
        <Progress.Section value={62} aria-label="Imported">
          <Progress.Label>62%</Progress.Label>
        </Progress.Section>
      </Progress.Root>
    ),
    {},
    [],
  ),
  name: "ProgressRoot",
  tags: ["!dev"],
};
export const ProgressSection = {
  ...story(
    "ProgressSection",
    (props: Record<string, unknown>) => (
      <Progress.Root size={32}>
        <Progress.Section value={62} aria-label="Imported" {...props}>
          <Progress.Label>62%</Progress.Label>
        </Progress.Section>
      </Progress.Root>
    ),
    {},
    [],
  ),
  name: "ProgressSection",
  tags: ["!dev"],
};
