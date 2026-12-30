import { Stack, Slider } from "@aquarelle-ui/react";
import { useState } from "react";

export const defaults = { thumbLabel: "Tide height", defaultValue: 40 };
export function Example(props: Partial<Parameters<typeof Slider>[0]> = {}) {
  const [current, set] = useState(props.defaultValue ?? defaults.defaultValue);
  const value = props.value ?? current;
  return (
    // The thumb is a little wider than the end of the track. The side padding keeps it inside.
    <Stack gap="xs" px="2xs">
      <output className="aq-tabular" style={props.disabled ? { color: "var(--aq-text-muted)" } : undefined}>
        <bdi>Tide height {value} cm</bdi>
      </output>
      <Slider
        {...defaults}
        {...props}
        onChange={(next) => {
          set(next);
          props.onChange?.(next);
        }}
      />
    </Stack>
  );
}
