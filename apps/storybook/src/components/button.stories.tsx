import { Button, Group } from "@aquarelle-ui/react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useState } from "react";

import { gallery, recommended, sizes } from "../catalog/gallery";
import { buttonPress } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { ButtonChoices } from "../examples/button-choices";
import { exampleSource } from "../source";
import { Example, defaults } from "./button";

export default {
  title: "Components/Actions/Button",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Button",
      Example: ButtonChoices,
      Gallery: gallery((look) => <Button {...look}>Save</Button>, { variant: recommended, size: sizes }),
      demoSource: exampleSource("button-choices"),

      description:
        "Give a primary action a clear label. Use one filled button for the most important choice in a group.",
      guidance:
        "Start with a verb. A disabled button cannot explain why it is unavailable, so put that reason nearby. A loading button keeps focus and ignores clicks. Announce the wait in a visible status beside it. Set `color` to `danger` when activation loses something.",
      alternatives: {
        Anchor: "activation takes someone to another page",
        ActionIcon: "space is tight and everyone knows the symbol",
        ButtonGroup: "a few actions work on the same thing",
      },
      pair: {
        do: 'Use a verb and its object, such as "Save changes".',
        avoid: 'Using a label that fits any screen, such as "OK" or "Submit".',
      },
      related: ["ActionIcon", "ButtonGroup", "Anchor"],
    },
  },
} satisfies Meta;
export const Playground = {
  ...story("Button", Example, defaults, ["onClick", "onFocus", "onBlur"]),
} satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: buttonPress };
export const Loading = { ...Playground, args: { ...Playground.args, loading: true } };
function SaveWithStatus(props: Parameters<typeof Example>[0]) {
  const [status, report] = useState("");
  const loading = status === "Saving…";
  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(report, 1500, "Changes saved.");
    return () => clearTimeout(timer);
  }, [loading]);
  return (
    <Group gap="sm">
      <Example {...props} loading={loading} onClick={() => report("Saving…")} />
      <output>{status}</output>
    </Group>
  );
}
export const SavingWithStatus = { ...story("Button", SaveWithStatus, defaults, []) };
export const Disabled = { ...Playground, args: { ...Playground.args, disabled: true } };
export const Danger = {
  ...Playground,
  args: { ...Playground.args, color: "danger", variant: "light", children: "Delete draft" },
};
export const Link = {
  ...Playground,
  args: { ...Playground.args, component: "a", href: "#details", children: "View details" },
};
function Counter({ children, ...props }: Parameters<typeof Button.GroupSection>[0]) {
  const [value, setValue] = useState(2);
  return (
    <Button.Group>
      <Button
        aria-label="Previous"
        aria-disabled={value <= 1}
        data-disabled={value <= 1}
        onClick={() => {
          if (value > 1) setValue(value - 1);
        }}
      >
        Previous
      </Button>
      <Button.GroupSection aria-live="polite" {...props}>
        <bdi dir="auto">
          {children && <>{children} </>}
          {value} of 8
        </bdi>
      </Button.GroupSection>
      <Button
        aria-label="Next"
        aria-disabled={value >= 8}
        data-disabled={value >= 8}
        onClick={() => {
          if (value < 8) setValue(value + 1);
        }}
      >
        Next
      </Button>
    </Button.Group>
  );
}
export const ButtonGroupSection = {
  ...story("Button.GroupSection", Counter, {}, []),
  name: "Button.GroupSection",
  tags: ["!dev"],
};
