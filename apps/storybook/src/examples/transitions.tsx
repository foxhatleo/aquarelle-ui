import { Button, Group, List, Stack, Switch, Text, useReducedMotion } from "@aquarelle-ui/react";
import { Disclosure, type Effect } from "@aquarelle-ui/react/motion";
import { useState } from "react";

const effects: Effect[] = ["expand", "fade", "slide", "scale", "instant"];
export function Example() {
  const [effect, choose] = useState<Effect>("expand");
  const [expressive, stagger] = useState(false);
  const [expanded, set] = useState(false);
  const reduced = useReducedMotion();
  const instant = reduced || effect === "instant";
  return (
    <Stack gap="sm">
      <Group gap="2xs">
        {effects.map((name) => (
          <Button
            key={name}
            size="compact-xs"
            aria-pressed={effect === name}
            variant={effect === name ? "filled" : "default"}
            onClick={() => choose(name)}
          >
            {name}
          </Button>
        ))}
      </Group>
      <Switch
        label="Stagger source entries"
        disabled={instant}
        checked={!instant && expressive}
        onChange={(e) => stagger(e.currentTarget.checked)}
      />
      {reduced && (
        <Text c="text-muted">
          <bdi>Your device requests reduced motion. Sources appear immediately.</bdi>
        </Text>
      )}
      <Disclosure
        label="Eight sources"
        expanded={expanded}
        onExpandedChange={set}
        stagger={!instant && expressive}
        effect={effect}
      >
        <List type="ordered" spacing="xs">
          <List.Item>March log for North Jetty</List.Item>
          <List.Item>Survey chart for South Pier</List.Item>
          <List.Item>Field notes from Salt Marsh</List.Item>
          <List.Item>Tide table for the first quarter</List.Item>
          <List.Item>Gauge readings from East Pier</List.Item>
          <List.Item>Calibration record for the new sensor</List.Item>
          <List.Item>Photographs of the lower walkway</List.Item>
          <List.Item>Ferry crew report for 16 March</List.Item>
        </List>
      </Disclosure>
    </Stack>
  );
}
