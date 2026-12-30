import { Button, Paper, Stack, Text, useClickOutside, useDisclosure } from "@aquarelle-ui/react";
import { useRef } from "react";

export function FocusExample() {
  const [opened, { toggle, close }] = useDisclosure();
  const outside = useClickOutside(close);
  const trigger = useRef<HTMLButtonElement>(null);
  function escape(event: React.KeyboardEvent) {
    if (event.key === "Escape" && opened) restore();
  }
  function restore() {
    close();
    trigger.current?.focus();
  }
  return (
    <Stack gap="sm" ref={outside}>
      <Button
        onKeyDown={escape}
        ref={trigger}
        onClick={toggle}
        aria-expanded={opened}
        style={{ alignSelf: "flex-start" }}
      >
        Station notes
      </Button>
      {opened && (
        <Paper>
          <Stack align="start">
            <Text>Sampled at low tide.</Text>
            <Button onKeyDown={escape} variant="default" onClick={restore}>
              Close notes
            </Button>
          </Stack>
        </Paper>
      )}
    </Stack>
  );
}
