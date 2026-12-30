"use client";
import {
  Progress as BaseProgress,
  ProgressRoot as BaseRoot,
  ProgressSection as BaseSection,
  useProps,
  useResolvedStylesApi,
  type ProgressFactory,
  type ProgressProps as BaseProps,
  type ProgressRootProps as BaseRootProps,
  type ProgressSectionProps as BaseSectionProps,
} from "@mantine/core";
import { useMergedRef } from "@mantine/hooks";
import { createContext, use, useRef, type ComponentProps } from "react";

import type { ProgressLabel } from "../components/display.js";
import type { Colored, StrictProps } from "../components/props.js";
import { ink } from "../theme/shared.js";
import { Handover } from "./handover.js";
import { withStatics, type WithStatics } from "./statics.js";

interface Share {
  /**
   * The filled share of the track, from 0 to 100. It has no effect while `indeterminate` is set.
   * @default 0
   */
  value?: number | undefined;
  /**
   * Shows that work goes on while nobody knows how much is left. A short piece glides along the track until a value
   * takes over. Screen readers get a progress bar without a value, so it still needs a name.
   * @default false
   */
  indeterminate?: boolean | undefined;
}
type LooseSectionProps = Omit<BaseSectionProps, keyof Share> & Share;
type LooseProps = Omit<BaseProps, keyof Share> & Share;
export type ProgressRootProps = StrictProps<ComponentProps<typeof BaseRoot>>;
export type ProgressSectionProps = StrictProps<Omit<BaseSectionProps, keyof Share>, Colored> & Share;
export type ProgressProps = StrictProps<Omit<BaseProps, keyof Share>, Colored> & Share;

const Vertical = createContext(false);
function Root(props: BaseRootProps) {
  const { orientation } = useProps("ProgressRoot", null, props);
  return (
    <Vertical value={orientation === "vertical"}>
      <BaseRoot {...props} />
    </Vertical>
  );
}
export const ProgressRoot: WithStatics<ProgressRootProps, typeof BaseRoot> = /* @__PURE__ */ withStatics(
  Root,
  BaseRoot,
);

/** Mantine moves the end of a piece with a curve of its own. */
const curve = { transitionTimingFunction: "var(--aq-motion-ease)" };
const clip = (insets: string) => `inset(${insets} round var(--progress-radius))`;
/** The edge that the piece comes from is the start of the text. */
const side = (sign: "+" | "-") => `calc(35% ${sign} 65% * var(--aq-inline-sign, 1))`;
/** Where the piece stands without motion, and the two places outside the track between which it glides. */
const across = {
  clipPath: clip("0 35%"),
  "--aq-from": clip(`0 ${side("+")} 0 ${side("-")}`),
  "--aq-to": clip(`0 ${side("-")} 0 ${side("+")}`),
};
const upwards = { clipPath: clip("35% 0"), "--aq-from": clip("100% 0 -30%"), "--aq-to": clip("-30% 0 100%") };
/**
 * The section of unknown length takes the rest of the track, and its clip shows a piece of it. That piece has no room for
 * a label. It is the same element as with a value, so it can move from where it is to that value.
 */
function Section(input: LooseSectionProps) {
  const props = useProps("ProgressSection", null, input);
  const { indeterminate = false, value = 0, withAria = true, ...others } = props;
  const { mod, className, style, ref, children, ...rest } = others;
  const piece = useRef<HTMLDivElement>(null);
  const merged = useMergedRef(ref, piece);
  const label = rest.color ? { "--aq-on-accent": ink(rest.color) } : {};
  const waiting = { ...(use(Vertical) ? upwards : across), flexShrink: 9999 };
  return (
    <Handover waiting={indeterminate} piece={piece}>
      <BaseSection
        {...(indeterminate && withAria && { role: "progressbar", "aria-valuemin": 0, "aria-valuemax": 100 })}
        {...rest}
        ref={merged}
        value={indeterminate ? 100 : value}
        withAria={withAria && !indeterminate}
        mod={[{ indeterminate }, mod]}
        className={[indeterminate && "aq-waiting", className].filter(Boolean).join(" ")}
        style={[curve, label, indeterminate ? waiting : {}, style ?? {}]}
      >
        {!indeterminate && children}
      </BaseSection>
    </Handover>
  );
}
export const ProgressSection: WithStatics<ProgressSectionProps, typeof BaseSection> = /* @__PURE__ */ withStatics(
  Section,
  BaseSection,
);

function Bar(input: LooseProps) {
  const props = useProps("Progress", null, input);
  const { value, indeterminate, color, classNames, styles, "aria-label": label, ...rest } = props;
  const resolved = useResolvedStylesApi<ProgressFactory>({ classNames, styles, props: props as BaseProps });
  const root = { ...rest, classNames: resolved.resolvedClassNames, styles: resolved.resolvedStyles };
  const section = { value, indeterminate, color, "aria-label": label };
  return (
    <ProgressRoot {...(root as unknown as ProgressRootProps)}>
      <ProgressSection {...(section as unknown as ProgressSectionProps)} />
    </ProgressRoot>
  );
}
const parts: { Root: typeof ProgressRoot; Section: typeof ProgressSection; Label: typeof ProgressLabel } = {
  Root: ProgressRoot,
  Section: ProgressSection,
  Label: BaseProgress.Label,
};
export const Progress: WithStatics<ProgressProps, typeof BaseProgress, typeof parts> = /* @__PURE__ */ withStatics(
  Bar,
  BaseProgress,
  parts,
);
