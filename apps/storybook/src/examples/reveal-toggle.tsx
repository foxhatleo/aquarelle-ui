import { Button, Stack } from "@aquarelle-ui/react";
import { Reveal } from "@aquarelle-ui/react/motion";
import { useState } from "react";

export function RevealToggle() {
  const [visible, show] = useState(true);
  return (
    <Stack align="start" gap="xs">
      <Button aria-expanded={visible} aria-controls="station-status" onClick={() => show(!visible)}>
        Station status
      </Button>
      <Reveal id="station-status" visible={visible}>
        All stations are up to date.
      </Reveal>
    </Stack>
  );
}
