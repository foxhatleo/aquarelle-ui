import { choiceSizes, fontSizes, leading } from "@aquarelle-ui/tokens";
import {
  type Checkbox,
  type CheckboxCard,
  type CheckboxIndicator,
  type Chip,
  type Radio,
  type RadioCard,
  type RadioIndicator,
  type Switch,
  rem,
} from "@mantine/core";

import { ink } from "./shared.js";

const choice = {
  input: "aq-choice",
  radio: "aq-choice",
  root: "aq-choice-row",
  inner: "aq-choice-box",
  labelWrapper: "aq-choice-text",
  icon: "aq-choice-icon",
};

interface Look {
  size?: string | number | undefined;
  labelPosition?: "left" | "right" | undefined;
}
const pixels = (value: string) => parseFloat(value) * 16;

/**
 * The lengths of a choice from the name of its size. Whole pixels keep the edges sharp, and an even sign has the same
 * space on both sides. Any other size is left to Mantine.
 */
function lengths({ size = "sm", labelPosition }: Look) {
  if (!Object.hasOwn(choiceSizes, size)) return undefined;
  const name = size as keyof typeof choiceSizes;
  const box = pixels(choiceSizes[name]);
  return {
    box: rem(box),
    sign: (share: number) => rem(2 * Math.round((box * share) / 2)),
    row: {
      "--aq-choice-top": rem(Math.round((pixels(fontSizes[name]) * Number(leading.body) - box) / 2)),
      [labelPosition === "left" ? "--label-offset-end" : "--label-offset-start"]: "var(--aq-space-xs)",
    },
  };
}

interface Marked extends Look {
  variant?: string | undefined;
  color?: string | undefined;
}
/** The mark of a filled box stands on its color. An outline box is empty, so its mark takes the color of the edge. */
const mark = (name: "checkbox" | "radio", { variant = "filled", color }: Marked) =>
  variant === "light" ? {} : { [`--${name}-icon-color`]: variant === "filled" ? ink(color) : `var(--${name}-color)` };
const box = (props: Marked) => ({ ...mark("checkbox", props), "--checkbox-size": lengths(props)?.box });
const dot = (props: Marked) => {
  const { box: size, sign } = lengths(props) ?? {};
  return { ...mark("radio", props), "--radio-size": size, "--radio-icon-size": sign?.(0.42) };
};
// The thumb and the space around it follow from the height.
const track = (props: Look) => {
  const { box: height } = lengths(props) ?? {};
  if (!height) return {};
  return {
    "--switch-height": height,
    "--switch-width": `calc(2 * ${height} - ${rem(4)})`,
    "--switch-thumb-size": `calc(${height} - ${rem(6)})`,
    "--switch-track-label-padding": rem(3),
    "--switch-label-font-size": `calc(${height} * 0.45)`,
  };
};

// Mantine gives an empty box the color of a line in dark.
const edge = { "--mantine-color-dark-4": "var(--aq-border-control)" };
const indicator = { defaultProps: { size: "sm" }, classNames: { indicator: "aq-choice-indicator" } } as const;

export function choices() {
  return {
    Chip: { classNames: { label: "aq-chip aq-hover" }, defaultProps: { variant: "filled" } } satisfies Parameters<
      typeof Chip.extend
    >[0],
    CheckboxIndicator: {
      ...indicator,
      vars: (_, props) => ({ indicator: { ...box(props), ...edge } }),
    } satisfies Parameters<typeof CheckboxIndicator.extend>[0],
    RadioIndicator: {
      ...indicator,
      vars: (_, props) => ({ indicator: { ...dot(props), ...edge } }),
    } satisfies Parameters<typeof RadioIndicator.extend>[0],
    CheckboxCard: { classNames: { card: "aq-choice-card aq-hover" } } satisfies Parameters<
      typeof CheckboxCard.extend
    >[0],
    RadioCard: { classNames: { card: "aq-choice-card aq-hover" } } satisfies Parameters<typeof RadioCard.extend>[0],
    Checkbox: {
      defaultProps: { size: "sm" },
      classNames: choice,
      vars: (_, props) => ({ root: { ...box(props), ...lengths(props)?.row } }),
    } satisfies Parameters<typeof Checkbox.extend>[0],
    Radio: {
      defaultProps: { size: "sm" },
      classNames: choice,
      vars: (_, props) => ({ root: { ...dot(props), ...lengths(props)?.row } }),
    } satisfies Parameters<typeof Radio.extend>[0],
    Switch: {
      defaultProps: { size: "sm" },
      // The stylesheet paints the thumb with the ink of the accent. The label keeps that of the page.
      styles: (_, { color }) => ({ track: color ? { "--aq-on-accent": ink(color) } : {} }),
      classNames: {
        track: "aq-choice-box aq-switch-track",
        input: "aq-switch-input",
        thumb: "aq-switch-thumb",
        root: "aq-choice-row",
        labelWrapper: "aq-choice-text",
      },
      vars: (_, props) => ({ root: { ...track(props), ...lengths(props)?.row } }),
    } satisfies Parameters<typeof Switch.extend>[0],
  };
}
