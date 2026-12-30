"use client";
import { useIsomorphicEffect, useMergedRef } from "@mantine/hooks";
import { useState, useRef, useId, useMemo, type ReactNode, type RefObject } from "react";

import { useLabels, useLocale } from "../provider/localization.js";
import { ignoreRepeats } from "../state/focus.js";
import { useControllable, type Ownership } from "../state/model.js";
import { groupProps, type RootProps } from "../state/root.js";
import { watchFocus } from "./focus.js";
import { splitEnglish, type SplitViewLabels } from "./labels.js";

/** Root attributes go to the element around both panes. */
export type SplitViewProps = Ownership<number, "size", "defaultSize"> & {
  /** The width of the first pane in percent, when the application owns it. */
  size?: number;
  /**
   * The width of the first pane to start with, in percent. Limits between 20 and 80 keep both panes readable.
   * @default 40
   */
  defaultSize?: number;
  /**
   * On narrow layouts, show only this pane. Without it both are stacked.
   * @default undefined
   */
  compactPane?: "primary" | "secondary";
  /** Reports when the container switches between a draggable divider and compact panes. */
  onCompactChange?: (compact: boolean) => void;
  /** The first pane, often a list. */
  primary: ReactNode;
  /** The second pane. */
  children: ReactNode;
  /** Names the divider, such as "Notes width". */
  label: string;
  /** Runs with each new size, also for every step of a drag. Sizes can have decimals. */
  onSizeChange?: (percent: number) => void;
  /** Runs when a drag ends or a click or key moves the divider. Save the final size here. */
  onSizeChangeEnd?: (percent: number) => void;
  /** Replace the provider's labels for this divider. */
  labels?: SplitViewLabels;
} & RootProps<HTMLDivElement>;
// A percentage limit alone can squeeze a pane to a handful of words near the stacking threshold.
function useSplitBounds(panes: RefObject<HTMLDivElement | null>, onCompactChange: SplitViewProps["onCompactChange"]) {
  const [minimum, setMinimum] = useState(20);
  const compact = useRef<boolean | undefined>(undefined);
  const notify = useRef(onCompactChange);
  useIsomorphicEffect(() => {
    notify.current = onCompactChange;
  }, [onCompactChange]);
  useIsomorphicEffect(() => {
    const root = panes.current;
    const grip = root?.querySelector<HTMLElement>(":scope > [role=separator]");
    if (!root || !grip) return;
    const focus = watchFocus(grip);
    const measure = () => {
      if (!root.getClientRects().length) {
        focus.forget();
        return;
      }
      const stacked = !grip.getClientRects().length;
      if (compact.current !== stacked) {
        compact.current = stacked;
        if (stacked && focus.held()) root.focus();
        notify.current?.(stacked);
      }
      if (stacked) return;
      const available = root.clientWidth - grip.offsetWidth;
      // Keep space for roughly 28 characters per line on each side.
      const em = parseFloat(getComputedStyle(root).fontSize);
      setMinimum(Math.min(50, Math.max(20, Math.ceil((100 * 14 * em) / available))));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    observer.observe(grip);
    return () => {
      observer.disconnect();
      focus.stop();
    };
  }, [panes]);
  return { minimum, maximum: 100 - minimum };
}
export function SplitView({
  primary,
  compactPane,
  children,
  label,
  size,
  defaultSize,
  onSizeChange,
  onSizeChangeEnd,
  onCompactChange,
  labels: own,
  ref,
  style,
  ...rest
}: SplitViewProps) {
  const locale = useLocale();
  const english = useMemo(() => splitEnglish(locale), [locale]);
  const labels = useLabels("splitView", english, own);
  const [percent, set] = useControllable(size, defaultSize ?? 40, onSizeChange);
  const [first] = useState(percent);
  const panes = useRef<HTMLDivElement>(null);
  const root = useMergedRef(panes, ref);
  const [placing, place] = useState(false);
  const { minimum, maximum } = useSplitBounds(panes, (compact) => {
    if (compact) place(false);
    onCompactChange?.(compact);
  });
  const clamp = (n: number) =>
    Math.max(minimum, Math.min(maximum, Number.isFinite(n) ? Math.round(n * 100) / 100 : 40));
  const width = clamp(percent);
  const rounded = Math.round(width);
  // Several moves can arrive before React renders the first, so compare with the last request and not with `width`.
  const requested = useRef(width);
  const drag = useRef({ offset: 0, from: width, moved: false });
  const position = (bar: HTMLElement, center: number) => {
    const rect = bar.parentElement!.getBoundingClientRect();
    const half = bar.getBoundingClientRect().width / 2;
    const available = rect.width - 2 * half;
    const x = getComputedStyle(bar).direction === "rtl" ? rect.right - center : center - rect.left;
    const next = available > 0 ? clamp((100 * (x - half)) / available) : width;
    return { next, offset: half + (next * available) / 100 };
  };
  const request = (next: number) => {
    requested.current = next;
    set(next);
  };
  /** Move the divider at once, for a key or a click. */
  const jump = (to: number) => {
    place(false);
    const next = clamp(to);
    if (next === width) return;
    request(next);
    onSizeChangeEnd?.(next);
  };
  const id = useId();
  // Server HTML needs the size as well, so render it. An effect would run only after the page has painted.
  const gridTemplateColumns = `minmax(0, ${width}fr) var(--aq-split-divider) minmax(0, ${100 - width}fr)`;
  return (
    <div
      {...groupProps("aq-split", rest)}
      data-compact-pane={compactPane}
      ref={root}
      style={{ ...style, gridTemplateColumns }}
      tabIndex={-1}
    >
      <div id={id}>{primary}</div>
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- A movable ARIA separator supports both keyboard and pointer. */}
      <div
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- Interactive splitter with adjustable value.
        role="separator"
        {...{ tabIndex: 0 }}
        aria-controls={id}
        aria-label={label}
        aria-orientation="vertical"
        aria-valuemin={minimum}
        aria-valuemax={maximum}
        aria-valuenow={rounded}
        aria-valuetext={labels.value(rounded)}
        data-placing={placing || undefined}
        onBlur={() => place(false)}
        onKeyDown={(e) => {
          if (placing && e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            place(false);
            return;
          }
          if (e.metaKey || e.ctrlKey || e.altKey) return;
          const step = getComputedStyle(e.currentTarget).direction === "rtl" ? -2 : 2;
          const n = (
            { ArrowLeft: rounded - step, ArrowRight: rounded + step, Home: minimum, End: maximum } as Record<
              string,
              number
            >
          )[e.key];
          if (n === undefined) return;
          e.preventDefault();
          jump(n);
        }}
        onClick={(e) => {
          if (drag.current.moved || e.detail > 1) return;
          const bar = e.currentTarget;
          if (placing) {
            ignoreRepeats();
            jump(position(bar, e.clientX).next);
          } else {
            bar.focus({ preventScroll: true });
            bar.style.removeProperty("--aq-split-preview");
            place(true);
          }
        }}
        onDoubleClick={() => jump(first)}
        onPointerDown={(e) => {
          if (placing || e.button !== 0) return;
          const grip = e.currentTarget.getBoundingClientRect();
          // Hold the divider where the reader took it, not at its center.
          drag.current = { offset: e.clientX - grip.left - grip.width / 2, from: width, moved: false };
          requested.current = width;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const bar = e.currentTarget;
          if (placing) {
            const { offset } = position(bar, e.clientX);
            bar.style.setProperty("--aq-split-preview", offset + "px");
            return;
          }
          if (!bar.hasPointerCapture(e.pointerId)) return;
          const { next } = position(bar, e.clientX - drag.current.offset);
          if (next !== requested.current) {
            drag.current.moved = true;
            request(next);
          }
        }}
        // Follows both a release and a canceled pointer.
        onLostPointerCapture={() => {
          if (requested.current !== drag.current.from) onSizeChangeEnd?.(requested.current);
        }}
      />
      <div>{children}</div>
    </div>
  );
}
