"use client";

import { RangeSlider as BaseRangeSlider, useProps, type RangeSliderProps as BaseProps } from "@mantine/core";
import type { ComponentProps } from "react";

import type { Colored, StrictProps } from "../components/props.js";
import { useControllable } from "./model.js";
import { withStatics, type WithStatics } from "./statics.js";

export type RangeSliderProps = StrictProps<ComponentProps<typeof BaseRangeSlider>, Colored>;
type Range = NonNullable<BaseProps["value"]>;

// Home and End move only the focused thumb. Keep the other endpoint fixed, even
// when dragging is configured to push it. Mantine handles arrows and Page Up/Down.
export function thumbLimit(
  {
    min = 0,
    max = 100,
    domain = [min, max],
    minRange = 10,
    maxRange = Infinity,
    step = 1,
    marks,
    restrictToMarks,
    precision,
  }: BaseProps,
  pair: Range,
  index: 0 | 1,
  end: boolean,
) {
  const lower = Math.max(min, domain[0]);
  const upper = Math.min(max, domain[1]);
  const other = pair[index === 0 ? 1 : 0];
  // Mark-only ranges follow the distinct, ordered marks rather than a continuous distance.
  if (restrictToMarks && marks) {
    const choices = marks
      .map((m) => m.value)
      .filter((v) => v >= lower && v <= upper && (index === 0 ? v < other : v > other));
    return choices.length ? (end ? Math.max(...choices) : Math.min(...choices)) : pair[index];
  }
  const from = Math.max(lower, index === 0 ? other - maxRange : other + minRange);
  const to = Math.min(upper, index === 0 ? other - minRange : other + maxRange);
  if (from > to || step <= 0) return pair[index];
  const units = end ? Math.floor((to - min) / step + 1e-9) : Math.ceil((from - min) / step - 1e-9);
  const raw = min + units * step;
  const value = precision === undefined ? Number(raw.toPrecision(14)) : Number(raw.toFixed(precision));
  return value < from - 1e-9 || value > to + 1e-9 ? pair[index] : value;
}

function RangeControl(input: ComponentProps<typeof BaseRangeSlider>) {
  const props = useProps("RangeSlider", null, input);
  const { defaultValue, value, onChange, onChangeEnd, thumbProps, disabled, ...rest } = props;
  const [pair, set] = useControllable<Range>(value, defaultValue ?? [rest.min ?? 0, rest.max ?? 100], onChange);
  return (
    <BaseRangeSlider
      {...rest}
      disabled={!!disabled}
      value={pair}
      onChange={set}
      {...(onChangeEnd ? { onChangeEnd } : {})}
      thumbProps={(index) => {
        const thumb = thumbProps?.(index);
        return {
          ...thumb,
          onKeyDown(event) {
            thumb?.onKeyDown?.(event);
            if (disabled || event.defaultPrevented || (event.key !== "Home" && event.key !== "End")) return;
            event.preventDefault();
            const next: Range = [...pair];
            next[index] = thumbLimit(props, pair, index, event.key === "End");
            if (next[index] === pair[index]) return;
            set(next);
            onChangeEnd?.(next);
          },
        };
      }}
    />
  );
}
export const RangeSlider: WithStatics<RangeSliderProps, typeof BaseRangeSlider> = /* @__PURE__ */ withStatics(
  RangeControl,
  BaseRangeSlider,
);
