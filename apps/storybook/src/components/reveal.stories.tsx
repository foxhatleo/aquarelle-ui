import { Button, Stack } from "@aquarelle-ui/react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { RevealToggle } from "../examples/reveal-toggle";
import { exampleSource } from "../source";
import { Example, defaults } from "./reveal";

export default {
  title: "Components/Motion/Reveal",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Reveal",
      Example: RevealToggle,
      demoSource: exampleSource("reveal-toggle"),
      description: "Animate visibility when another control owns the state.",
      guidance: "Keep `visible` with the control that changes it.",
      accessibility:
        "Tell assistive technology about the state with `aria-expanded` on that control. Hidden content is inert, so move focus to a visible control before you hide something that can hold it.",
      tryIt: "Press Station status to hide the panel and show it again.",
      alternatives: { Disclosure: "a button of its own should open the content" },
      related: ["Disclosure", "Spoiler"],
    },
  },
} satisfies Meta;
/** The button edits the `visible` control, so the two stay in step. */
function WithTrigger({ onToggle, ...props }: Parameters<typeof Example>[0] & { onToggle: () => void }) {
  return (
    <Stack align="start" gap="xs">
      <Button aria-expanded={!!props.visible} onClick={onToggle}>
        Station status
      </Button>
      <Example {...props} />
    </Stack>
  );
}
export const Playground = {
  ...story("Reveal", WithTrigger, defaults, [], {
    adapt: (props, update) => ({ ...props, onToggle: () => update({ visible: !props.visible }) }),
  }),
} satisfies StoryObj;
export const Hidden = { ...Playground, args: { ...Playground.args, visible: false } };
export const Instant = { ...Playground, args: { ...Playground.args, effect: "instant" } };
