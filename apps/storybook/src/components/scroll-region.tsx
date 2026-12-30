import { ScrollRegion, Stack, Text } from "@aquarelle-ui/react";

export const defaults = { label: "Observation fields" };
export function Example(props: Partial<Parameters<typeof ScrollRegion>[0]> = {}) {
  return (
    <Stack gap="sm" maw="24rem">
      <Text c="text-muted">
        <bdi>Scroll horizontally to see all fields.</bdi>
      </Text>
      <div dir="ltr">
        <ScrollRegion {...defaults} {...props}>
          <pre
            style={{
              margin: 0,
              padding: "var(--aq-space-sm)",
              background: "var(--aq-code-bg)",
              borderRadius: "var(--aq-radius-sm)",
            }}
          >
            station,latitude,longitude,depth,temperature,visibility,cloud_cover,wind_direction
          </pre>
        </ScrollRegion>
      </div>
    </Stack>
  );
}
