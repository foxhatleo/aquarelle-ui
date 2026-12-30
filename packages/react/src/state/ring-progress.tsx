"use client";
import {
  Box,
  getThemeColor,
  RingProgress as BaseRing,
  Tooltip,
  useMantineTheme,
  useProps,
  useStyles,
  type RingProgressFactory,
  type RingProgressProps as BaseProps,
  type UseStylesInput,
} from "@mantine/core";
import { useMergedRef } from "@mantine/hooks";
import { useRef, type CSSProperties } from "react";

import type { Colored, StrictProps } from "../components/props.js";
import { Handover } from "./handover.js";
import { arcs, type Arc } from "./ring-layout.js";
import { withStatics, type WithStatics } from "./statics.js";

type Section = Omit<BaseProps["sections"][number], "color"> & Colored;
interface Shares {
  /**
   * The shares of the ring, each with a `value` from 0 to 100, a `color` and an optional `tooltip`. Their values have no
   * effect while `indeterminate` is set. Defaults to an empty ring.
   */
  sections?: Section[] | undefined;
  /**
   * Shows that work goes on while nobody knows how much is left. A short piece in the color of the first section travels
   * around the ring until the values take over. Screen readers get a progress bar without a value, so the ring needs a
   * name.
   * @default false
   */
  indeterminate?: boolean | undefined;
}
type Rest = Omit<BaseProps, "roundCaps" | "sectionGap" | "sections">;
export type RingProgressProps = StrictProps<Rest> & Shares;

/** The space between two round ends, in pixels. */
const gap = 2;
const ease = "var(--aq-motion-ease)";
const piece: Arc = { start: 0, length: 25 };

/** A name needs a role. One share is a progress bar with a value, and several are a group. */
function semantics({ indeterminate, sections = [], ...props }: Rest & Shares) {
  const only = sections.length === 1 ? sections[0] : undefined;
  if (!indeterminate && !props["aria-label"] && !props["aria-labelledby"]) return {};
  if (!indeterminate && !only) return { role: "group" };
  const value = !indeterminate && only && { "aria-valuenow": only.value, "aria-valuetext": `${only.value}%` };
  return { role: "progressbar", "aria-valuemin": 0, "aria-valuemax": 100, ...value };
}

// Mantine rounds only the outer ends of its first and last section, and draws no track below the round part. Its styles
// and its measures apply here too.
function Ring(input: Rest & Shares) {
  const props = useProps("RingProgress", { size: 120, startAngle: 270 }, input);
  const { classNames, className, style, styles, unstyled, vars, attributes, label, sections = [], ...others } = props;
  const { size, thickness, startAngle: _angle, transitionDuration: _time, rootColor, indeterminate, ...rest } = others;
  // A theme can still set another thickness. The limit is the one that Mantine has.
  const width = Math.min(thickness ?? size / 10, size / 4);
  const theme = useMantineTheme();
  const getStyles = useStyles<RingProgressFactory>({
    name: "RingProgress",
    classes: BaseRing.classes,
    // The space for the label depends on it.
    props: { ...props, sections, thickness: width },
    className,
    style,
    classNames,
    styles,
    unstyled,
    attributes,
    vars,
    varsResolver: BaseRing.varsResolver,
  } as UseStylesInput<RingProgressFactory>);
  const first = useRef<SVGCircleElement>(null);
  const merged = useMergedRef(first, sections[0]?.ref);
  const radius = (size * 0.9 - width * 2) / 2;
  const percent = (length: number) => (length / (2 * Math.PI * radius)) * 100;
  const cap = percent(width);
  const known = arcs(
    sections.map(({ value }) => value),
    cap,
    percent(gap),
  );
  const shares: (Partial<Section> | undefined)[] = indeterminate && !sections.length ? [undefined] : sections;
  const paint = (color: string | undefined, mark?: string) =>
    getStyles("curve", {
      className: mark,
      style: { "--curve-color": color, transitionTimingFunction: ease } as CSSProperties,
    });
  const circle = { cx: size / 2, cy: size / 2, r: radius, strokeWidth: width, fill: "none" };
  return (
    <Handover waiting={!!indeterminate} piece={first}>
      <Box {...getStyles("root")} {...semantics(props)} {...rest}>
        <svg {...getStyles("svg")} viewBox={`0 0 ${size} ${size}`}>
          <circle {...circle} {...paint(rootColor && getThemeColor(rootColor, theme))} />
          {shares.map(({ value: _value, color, tooltip, ...native } = {}, index) => {
            // The first section stands for the unknown. The others wait at their places without a length.
            const { start, length } = !indeterminate
              ? known[index]!
              : index
                ? { start: known[index]!.start, length: 0 }
                : piece;
            // The round ends lie outside the dash, but a closed ring has none.
            const end = length < 100 ? Math.min(cap, length) : 0;
            const dash = Math.max(0, length - end);
            return (
              <Tooltip.Floating key={index} disabled={!tooltip} label={tooltip}>
                <circle
                  visibility={length ? undefined : "hidden"}
                  {...native}
                  ref={index ? native.ref : merged}
                  {...circle}
                  {...paint(getThemeColor(color, theme), indeterminate && !index ? "aq-waiting" : undefined)}
                  pathLength={100}
                  strokeLinecap="round"
                  strokeDasharray={`${dash} ${100 - dash}`}
                  strokeDashoffset={100 - start - end / 2}
                />
              </Tooltip.Floating>
            );
          })}
        </svg>
        {label && <div {...getStyles("label")}>{label}</div>}
      </Box>
    </Handover>
  );
}
export const RingProgress: WithStatics<RingProgressProps, typeof BaseRing> = /* @__PURE__ */ withStatics(
  Ring,
  BaseRing,
);
