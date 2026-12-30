"use client";
import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";

import { useLayer } from "../state/layers.js";
import { addMonths, today, type Limits } from "./calendar-days.js";
import type { DateFormat } from "./date-format.js";

/** The months of a year, or every year in reach, as the first day of each. */
function targets(unit: "month" | "year", month: string, { min, max }: Limits) {
  if (unit === "month") return Array.from({ length: 12 }, (_, index) => addMonths(month.slice(0, 4) + "-01-01", index));
  const [shown, now] = [month, today()].map((day) => Number(day.slice(0, 4))) as [number, number];
  // Any other year can be typed.
  const first = min ? Number(min.slice(0, 4)) : Math.min(shown, now - 120);
  const last = max ? Number(max.slice(0, 4)) : Math.max(shown, now + 50);
  return Array.from({ length: Math.max(last - first + 1, 0) }, (_, index) =>
    String(first + index)
      .padStart(4, "0")
      .concat(month.slice(4)),
  );
}

export interface ChoicesProps {
  unit: "month" | "year";
  /** The month in view. */
  month: string;
  format: DateFormat;
  limits: Limits;
  onPick: (month: string) => void;
  onLeave: () => void;
}
/** Months or years to jump to, in place of the days. */
export function Choices({ unit, month, format, limits, onPick, onLeave }: ChoicesProps) {
  // Either fills the space of the days. The names of months are longer.
  const columns = unit === "month" ? 2 : 3;
  const list = useRef<HTMLDivElement>(null);
  const options = targets(unit, month, limits);
  const [at, move] = useState(() => Math.max(options.indexOf(month), 0));
  // Escape closes this list before the calendar.
  useLayer(true, onLeave);
  // Some of the month is within the limits. A year in the list always is, and leads to its closest month.
  const allowed = (target: string) =>
    unit === "year" || (!(limits.min && addMonths(target, 1) <= limits.min) && !(limits.max && target > limits.max));
  useLayoutEffect(() => {
    const option = list.current?.children[at] as HTMLElement | undefined;
    if (!list.current || !option) return;
    option.focus({ preventScroll: true });
    // Only this list may scroll, not the page behind it. Whole rows stay in view.
    const { scrollTop, clientHeight } = list.current;
    const { offsetTop, offsetHeight } = option;
    if (offsetTop < scrollTop) list.current.scrollTop = offsetTop;
    else if (offsetTop + offsetHeight > scrollTop + clientHeight)
      list.current.scrollTop = offsetTop - (scrollTop ? clientHeight - offsetHeight : 3 * offsetHeight);
  }, [at]);

  function press(event: KeyboardEvent<HTMLElement>) {
    const forward = getComputedStyle(event.currentTarget).direction === "rtl" ? -1 : 1;
    const steps: Record<string, number> = {
      ArrowLeft: -forward,
      ArrowRight: forward,
      ArrowUp: -columns,
      ArrowDown: columns,
      PageUp: -columns * 4,
      PageDown: columns * 4,
      Home: -options.length,
      End: options.length,
    };
    const step = steps[event.key];
    if (step !== undefined) move(Math.min(Math.max(at + step, 0), options.length - 1));
    else if (event.key !== "Enter" && event.key !== " ") return;
    else if (!event.repeat && allowed(options[at]!)) onPick(options[at]!);
    event.preventDefault();
  }
  return (
    <div
      ref={list}
      className="aq-calendar-choices"
      data-unit={unit}
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- A native list opens a popup of the system.
      role="listbox"
      tabIndex={-1}
      aria-label={format.names[unit]}
      onKeyDown={press}
    >
      {options.map((target, index) => (
        // oxlint-disable-next-line jsx-a11y/click-events-have-key-events -- The list answers the keys.
        <div
          key={target}
          // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- As for the list.
          role="option"
          tabIndex={index === at ? 0 : -1}
          aria-selected={target === month}
          aria-disabled={!allowed(target) || undefined}
          onClick={() => allowed(target) && onPick(target)}
        >
          {unit === "month" ? format.month(target) : format.year(target)}
        </div>
      ))}
    </div>
  );
}
