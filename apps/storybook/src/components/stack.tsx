import { Paper, Stack } from "@aquarelle-ui/react";

export const defaults = { gap: "sm" } as const;
export function Example(props: Partial<Parameters<typeof Stack>[0]> = {}) {
  return (
    <Stack {...defaults} {...props}>
      {["North Jetty", "East Pier", "South Bank"].map((name) => (
        <Paper key={name} withBorder>
          {name}
        </Paper>
      ))}
    </Stack>
  );
}
