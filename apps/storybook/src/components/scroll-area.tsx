import { ScrollArea, Stack, Text } from "@aquarelle-ui/react";

export const defaults = { h: 130, offsetScrollbars: true };
export function Example(props: Partial<Parameters<typeof ScrollArea>[0]> = {}) {
  return (
    <ScrollArea {...defaults} viewportProps={{ tabIndex: 0, role: "region", "aria-label": "Observations" }} {...props}>
      <Stack gap="xs">
        {Array.from({ length: 12 }, (_, i) => (
          <Text key={i}>Observation {i + 1}</Text>
        ))}
      </Stack>
    </ScrollArea>
  );
}
