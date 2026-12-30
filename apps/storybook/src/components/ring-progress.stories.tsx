import { Button, Stack } from "@aquarelle-ui/react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { countFiles } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./ring-progress";

export default {
  title: "Components/Feedback/RingProgress",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "RingProgress",
      Example,
      description: "Summarize a proportion in a circular indicator.",
      guidance:
        "Say what the share is of, in or beside the ring. Keep the sum of the sections within 100. A share too small to draw shows as a dot. Set `indeterminate` until the total is known.",
      accessibility:
        "Name the ring with `aria-label`. With one section it is then a progress bar with a value. With several it is a group, so repeat their values in text. A ring without a name needs all of it in text, and an `indeterminate` one always needs a name.",
      alternatives: { Progress: "the value changes while people wait", Loader: "there is only a small spot" },
      related: ["Progress", "Loader"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("RingProgress", Example, defaults, []) } satisfies StoryObj;
export const SeveralSections = {
  ...Playground,
  args: {
    ...Playground.args,
    sections: [{ value: 45 }, { value: 32, color: "jade" }, { value: 3, color: "amber" }],
  },
} satisfies StoryObj;
export const Indeterminate = { ...Playground, args: { ...Playground.args, indeterminate: true } };

function CountedLater(props: Parameters<typeof Example>[0]) {
  const [known, count] = useState(false);
  return (
    <Stack align="start">
      <Example {...props} indeterminate={!known} />
      <Button variant="default" onClick={() => count(!known)}>
        {known ? "Start again" : "Count the files"}
      </Button>
    </Stack>
  );
}
export const UnknownToKnown = {
  ...story("RingProgress", CountedLater, defaults, []),
  name: "Unknown to known",
} satisfies StoryObj;
export const Interaction = { ...UnknownToKnown, name: "Interaction", tags: ["!dev"], play: countFiles };
