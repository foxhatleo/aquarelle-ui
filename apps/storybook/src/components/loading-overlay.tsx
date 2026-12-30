import { Button, LoadingOverlay, Paper, Stack } from "@aquarelle-ui/react";
import { useState } from "react";

export const defaults = { visible: true };
export function Example(props: Partial<Parameters<typeof LoadingOverlay>[0]> = {}) {
  const [saved, save] = useState(false);
  return (
    <Stack>
      <output>{props.visible === false ? (saved ? "Saved" : "Ready") : "Updating survey…"}</output>
      <Paper pos="relative" withBorder aria-busy={props.visible ?? true}>
        <Button onClick={() => save(true)} disabled={props.visible ?? true}>
          Save
        </Button>
        <LoadingOverlay {...defaults} {...props} />
      </Paper>
    </Stack>
  );
}
