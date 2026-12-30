import { Button, CloseButton, Group, Paper, Portal, Stack, Text } from "@aquarelle-ui/react";
import { useId, useRef, useState } from "react";

export const defaults = {};
const focus = (node: HTMLElement | null) => node?.focus();
export function Example(props: Partial<Parameters<typeof Portal>[0]> = {}) {
  const [updated, setUpdated] = useState(false);
  const message = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  function dismiss() {
    setUpdated(false);
    trigger.current?.focus();
  }
  return (
    // This card clips its content and would hold a fixed notice inside. Key presses in the portal still arrive here.
    <Paper withBorder style={{ contain: "paint" }} onKeyDown={(e) => e.key === "Escape" && updated && dismiss()}>
      <Stack align="start">
        <Text>
          <bdi>The notice opens in the corner of the window, outside this card.</bdi>
        </Text>
        <Button ref={trigger} onClick={() => setUpdated(true)}>
          Update tide table
        </Button>
      </Stack>
      {updated && (
        <Portal {...defaults} {...props}>
          <Paper
            component="aside"
            aria-label="Tide notice"
            withBorder
            shadow="lg"
            bg="surface-raised"
            p="sm"
            ms="md"
            pos="fixed"
            style={{
              insetBlockEnd: "max(var(--aq-space-md), env(safe-area-inset-bottom))",
              insetInlineEnd: "max(var(--aq-space-md), env(safe-area-inset-left), env(safe-area-inset-right))",
            }}
          >
            <Group gap="sm" wrap="nowrap">
              <Text id={message}>Tide table updated</Text>
              <CloseButton ref={focus} aria-label="Dismiss" aria-describedby={message} onClick={dismiss} />
            </Group>
          </Paper>
        </Portal>
      )}
    </Paper>
  );
}
