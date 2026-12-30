import { ColorPicker, Text, TextInput, useMantineTheme } from "@mantine/core";
import { useMove } from "@mantine/hooks";
import { useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";

import { useLocale } from "../provider/localization.js";
import { clamp, read, readNumber, write, type Color } from "./color-math.js";

const { slider, sliderOverlay, saturation, saturationOverlay, thumb } = ColorPicker.classes;
const shade = "inset 0 0 0 1px rgb(0 0 0 / 10%), inset 0 0 4px rgb(0 0 0 / 15%)";
const checks =
  "repeating-conic-gradient(var(--slider-checkers) 0 25%, var(--mantine-color-body) 0 50%) 0 0 / 0.5rem 0.5rem";

// Mantine's classes read this on the surface itself.
const surfaceStyle = { "--cp-thumb-size": "1rem" } as CSSProperties;
// As high as a small control. A touch screen raises that, and with it the space between two sliders.
const sliderStyle = { ...surfaceStyle, marginBlock: "calc((var(--aq-control-compact-xs) - 1.125rem) / 2)" };
// The white edge of a thumb needs a dark one to show on white. The same goes for the ring that Mantine draws in the focus
// color, which can be the color below it.
const edge = "0 0 0 1px rgb(0 0 0 / 50%)";
const halo = "0 0 0 4px #fff, 0 0 0 5px rgb(0 0 0 / 50%)";

/** A step of 1, or of 10 with Shift or a page key. */
function stepOf({ key, shiftKey }: KeyboardEvent) {
  if (key === "PageUp") return 10;
  if (key === "PageDown") return -10;
  const size = shiftKey ? 10 : 1;
  return key === "ArrowUp" ? size : key === "ArrowDown" ? -size : 0;
}
const sideways = ({ key, shiftKey }: KeyboardEvent) =>
  (key === "ArrowRight" ? 1 : key === "ArrowLeft" ? -1 : 0) * (shiftKey ? 10 : 1);

interface Handle {
  label: string;
  /** What assistive technology reads for the value. */
  text: string;
  /** Runs when a finger or the mouse takes hold, and when it lets go. */
  onHold: (held: boolean) => void;
}
interface SurfaceProps extends Handle {
  className: string;
  now: number;
  max: number;
  /** The place of the thumb from the upper left corner, from 0 to 1. */
  x: number;
  y?: number;
  layers: readonly CSSProperties[];
  layerClass: string;
  color: string;
  /** Whether focus starts here when the dialog opens. */
  first?: boolean;
  onMove: (place: { x: number; y: number }) => void;
  onKey: (event: KeyboardEvent) => boolean;
}
/**
 * The surface under a thumb, drawn as in Mantine's picker. White, black and red stay on the same side in every language,
 * as they do below the field, so an arrow key always moves the thumb the way it points.
 */
function Surface(props: SurfaceProps) {
  const { label, text, now, max, x, y, layers, layerClass, className, color, first, onHold, onMove, onKey } = props;
  const { focusRing } = useMantineTheme();
  const [ringed, ring] = useState(false);
  // A drag passes many values, and only the last one is worth reading aloud.
  const [frozen, freeze] = useState<{ now: number; text: string }>();
  const { ref } = useMove(onMove, {
    onScrubStart: () => {
      freeze({ now, text });
      onHold(true);
    },
    onScrubEnd: () => {
      freeze(undefined);
      onHold(false);
    },
  });
  const spoken = frozen ?? { now, text };
  return (
    <div
      ref={ref}
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- A native range has one axis and no surface to paint.
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={spoken.now}
      aria-valuetext={spoken.text}
      className={className}
      style={y === undefined ? sliderStyle : surfaceStyle}
      data-focus-ring={focusRing}
      data-autofocus={first || undefined}
      // Dragging cancels the press, which would otherwise move focus here.
      onPointerDown={(event) => event.currentTarget.focus({ preventScroll: true })}
      onFocus={(event) => ring(event.currentTarget.matches(":focus-visible"))}
      onBlur={() => ring(false)}
      onKeyDown={(event) => {
        ring(true);
        if (!event.ctrlKey && !event.metaKey && !event.altKey && onKey(event)) event.preventDefault();
      }}
    >
      {layers.map((style, i) => (
        <div key={i} className={layerClass} style={style} />
      ))}
      <div
        className={thumb}
        style={
          {
            "--thumb-x-offset": `${x * 100}%`,
            "--thumb-y-offset": y === undefined ? "50%" : `${y * 100}%`,
            backgroundColor: color,
            boxShadow: ringed && focusRing !== "never" ? halo : edge,
          } as CSSProperties
        }
      />
    </div>
  );
}

export function ColorArea({
  color,
  onChange,
  ...rest
}: Handle & { color: Color; onChange: (change: { saturation: number; value: number }) => void }) {
  const { hue, saturation: s, value: v } = color;
  const step = (from: number, by: number) => (by ? clamp(Math.round(from) + by, 100) : from);
  const move = (right: number, up: number) => onChange({ saturation: step(s, right), value: step(v, up) });
  return (
    <Surface
      {...rest}
      first
      className={`${saturation} aq-color-area`}
      layerClass={`${saturationOverlay} aq-color-fill`}
      layers={[
        { background: `hsl(${hue} 100% 50%)` },
        { background: "linear-gradient(90deg, #fff, transparent)" },
        { background: "linear-gradient(0deg, #000, transparent)", boxShadow: shade },
      ]}
      color={write("hex", color)}
      now={Math.round(s)}
      max={100}
      x={s / 100}
      y={1 - v / 100}
      onMove={({ x, y }) => onChange({ saturation: x * 100, value: (1 - y) * 100 })}
      onKey={(event) => {
        const [right, up] = [sideways(event), stepOf(event)];
        if (event.key === "Home" || event.key === "End") move(event.key === "End" ? 100 : -100, 0);
        else if (right || up) move(right, up);
        else return false;
        return true;
      }}
    />
  );
}

/** The slider for the hue, or for the opacity of `through`. */
export function ColorSlider({
  value,
  max,
  through,
  onChange,
  ...rest
}: Handle & { value: number; max: number; through?: string; onChange: (value: number) => void }) {
  const layers = through
    ? [{ background: checks }, { background: `linear-gradient(90deg, transparent, ${through})`, boxShadow: shade }]
    : [{ background: "linear-gradient(90deg, red, #ff0, #0f0, #0ff, #00f, #f0f, red)", boxShadow: shade }];
  return (
    <Surface
      {...rest}
      className={`${slider} aq-color-slider`}
      layerClass={`${sliderOverlay} aq-color-fill`}
      layers={layers}
      color={through ? "transparent" : `hsl(${value} 100% 50%)`}
      now={Math.round(value)}
      max={max}
      x={value / max}
      onMove={({ x }) => onChange(x * max)}
      onKey={(event) => {
        const step = sideways(event) + stepOf(event);
        if (event.key === "Home" || event.key === "End") onChange(event.key === "End" ? max : 0);
        else if (step) onChange(clamp(Math.round(value) + step, max));
        else return false;
        return true;
      }}
    />
  );
}

/** What is typed stays as it is until the field loses focus. Then the field shows what became of it. */
function useDraft(shown: string) {
  const [draft, edit] = useState<string>();
  return { text: draft ?? shown, draft, edit, settle: () => edit(undefined) };
}
const small = {
  size: "xs",
  autoComplete: "off",
  spellCheck: false,
  // Rows of short fields stand close together, so a label has to stay closer to its own.
  labelProps: { style: { marginBlockEnd: "var(--aq-space-2xs)" } },
} as const;

export function NumberField({
  label,
  value,
  max,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  max: number;
  unit?: ReactNode;
  onChange: (value: number) => void;
}) {
  const { format } = new Intl.NumberFormat(useLocale(), { useGrouping: false });
  const { text, edit, settle } = useDraft(format(value));
  return (
    <TextInput
      {...small}
      label={label}
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- A native number field drops the digits of other scripts.
      role="spinbutton"
      inputMode="numeric"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      classNames={{ input: "aq-tabular aq-number" }}
      {...(unit !== undefined && {
        rightSection: (
          <Text span aria-hidden size="xs" c="dimmed">
            {unit}
          </Text>
        ),
        rightSectionWidth: "1.5rem",
        rightSectionPointerEvents: "none",
      })}
      value={text}
      onChange={(event) => {
        edit(event.currentTarget.value);
        const typed = readNumber(event.currentTarget.value);
        if (typed !== undefined) onChange(clamp(Math.round(typed), max));
      }}
      onBlur={settle}
      onKeyDown={(event) => {
        const step = stepOf(event);
        if (!step) return;
        event.preventDefault();
        settle();
        onChange(clamp(value + step, max));
      }}
    />
  );
}

export function HexField({
  color,
  onChange,
  ...rest
}: {
  label: string;
  style: CSSProperties;
  color: Color;
  onChange: (color: Color) => void;
}) {
  const { text, draft, edit, settle } = useDraft(write("hex", color));
  /** A code without an opacity leaves the one from before. */
  const take = (next: string) => {
    const typed = read(next);
    if (typed) onChange(/^#?(\w{4}|\w{8})$|a\(/i.test(next.trim()) ? typed : { ...typed, alpha: color.alpha });
  };
  return (
    <TextInput
      {...small}
      {...rest}
      classNames={{ input: "aq-identifier" }}
      value={text}
      onChange={(event) => {
        const next = event.currentTarget.value;
        edit(next);
        // Three or four digits can be the start of a longer code, so they count when the field loses focus.
        if (next.trim().replace("#", "").length > 5) take(next);
      }}
      onBlur={() => {
        if (draft !== undefined) take(draft);
        settle();
      }}
    />
  );
}
