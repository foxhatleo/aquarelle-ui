import { Button, FocusTrap, Stack, Text } from "@aquarelle-ui/react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState, useRef } from "react";

import { story } from "../catalog/playground";
import { Example, defaults } from "./focus-trap";
export default {
  title: "Components/Accessibility/FocusTrap",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "FocusTrap",
      Example,
      description: "Keep keyboard focus within a temporary task.",
      guidance:
        "Use it for a modal surface that you build yourself. Handle Escape and return focus to the trigger when it closes.",
      tryIt: "Choose Review, then tab through the controls. Escape or Release focus leaves the trap.",
      alternatives: { Modal: "a dialog fits, which traps and returns focus by itself" },
      related: ["Modal", "SkipLink"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("FocusTrap", Example, defaults, []) } satisfies StoryObj;

function InitialFocusExample() {
  const [active, setActive] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  function close() {
    setActive(false);
    trigger.current?.focus();
  }
  return (
    <Stack align="start" gap="sm">
      <Button ref={trigger} onClick={() => setActive(true)} aria-expanded={active}>
        Review details
      </Button>
      {active && (
        <FocusTrap>
          <Stack align="start" gap="sm">
            <FocusTrap.InitialFocus />
            <Text>Check the survey before continuing.</Text>
            <Button
              onClick={close}
              onKeyDown={(event) => {
                if (event.key === "Escape") close();
              }}
            >
              Continue
            </Button>
          </Stack>
        </FocusTrap>
      )}
    </Stack>
  );
}
export const FocusTrapInitialFocus = {
  ...story("FocusTrap.InitialFocus", InitialFocusExample),
  name: "FocusTrap.InitialFocus",
  tags: ["!dev"],
};
