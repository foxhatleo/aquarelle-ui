import { Stack, RangeSlider } from "@aquarelle-ui/react";
import { useState } from "react";

export const defaults = {
  thumbFromLabel: "Minimum depth",
  thumbToLabel: "Maximum depth",
  defaultValue: [12, 58] as [number, number],
};
export function Example(props: Partial<Parameters<typeof RangeSlider>[0]> = {}) {
  const [current, set] = useState(props.defaultValue ?? defaults.defaultValue);
  const value = props.value ?? current;
  return (
    // The thumb is a little wider than the end of the track. The side padding keeps it inside.
    <Stack gap="xs" px="2xs">
      <output className="aq-tabular" style={props.disabled ? { color: "var(--aq-text-muted)" } : undefined}>
        <bdi>
          Depth range {value[0]}–{value[1]} cm
        </bdi>
      </output>
      <RangeSlider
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
