import { useMediaQuery } from "@mantine/hooks";
import { useState } from "react";

import {
  addDays,
  addMonths,
  clamp,
  dayOfWeek,
  monthOf,
  monthsBetween,
  readDay,
  today,
  within,
  type Limits,
} from "./calendar-days.js";

/** Two months of small days, or of large ones for a finger. */
const wide = "(min-width: 32em) and (pointer: fine), (min-width: 45em)";

export interface CalendarOptions {
  /** One date, or the first and the last one of a period. Empty when not set. */
  days: readonly string[];
  /** The date to start at. */
  active: number;
  limits: Limits;
  onChoose: (days: string[]) => void;
}
/** Which list replaces the days of a month. */
export interface Choosing {
  pane: number;
  unit: "month" | "year";
}

/** The day that a key moves to, or undefined for a key that moves nowhere. */
export function dayAfterKey(
  day: string,
  event: { key: string; shiftKey: boolean },
  { rtl, weekStart }: { rtl: boolean; weekStart: number },
) {
  const forward = rtl ? -1 : 1;
  const column = dayOfWeek(day, weekStart);
  switch (event.key) {
    case "ArrowLeft":
      return addDays(day, -forward);
    case "ArrowRight":
      return addDays(day, forward);
    case "ArrowUp":
      return addDays(day, -7);
    case "ArrowDown":
      return addDays(day, 7);
    case "Home":
      return addDays(day, -column);
    case "End":
      return addDays(day, 6 - column);
    case "PageUp":
      return addMonths(day, event.shiftKey ? -12 : -1);
    case "PageDown":
      return addMonths(day, event.shiftKey ? 12 : 1);
    default:
      return;
  }
}

function start({ days, active, limits }: CalendarOptions) {
  const known = [days[active], ...days].map(readDay).find(Boolean);
  const day = clamp(known ?? today(), limits);
  const first = readDay(days[0]);
  // Show a period from its beginning when that leaves the day in view.
  return { day, month: monthOf(first && monthsBetween(first, day) === 1 ? first : day) };
}

export function useCalendar(options: CalendarOptions) {
  const { days, limits, onChoose } = options;
  const period = days.length > 1;
  const panes = useMediaQuery(wide, false, { getInitialValueInEffect: false }) && period ? 2 : 1;
  const [place, move] = useState(() => start(options));
  const [anchor, hold] = useState<string>();
  const [pointed, point] = useState<string>();
  const [choosing, choose] = useState<Choosing>();
  // A date that is typed while the calendar is open takes it along.
  const [seen, see] = useState(days);
  if (days.some((day, index) => day !== seen[index])) {
    see(days);
    const typed = days.findIndex((day, index) => day !== seen[index]);
    if (readDay(days[typed])) move(start({ ...options, active: typed }));
  }

  const { day } = place;
  const offset = monthsBetween(place.month, day);
  const month = offset < 0 || offset >= panes ? addMonths(monthOf(day), offset < 0 ? 0 : 1 - panes) : place.month;
  const months = panes === 2 ? [month, addMonths(month, 1)] : [month];
  const settle = (next: string, first = month) => move({ day: clamp(next, limits), month: first });
  const first = readDay(days[0]);
  const last = readDay(days.at(-1));
  const [from, to] = anchor ? [anchor, pointed ?? anchor].toSorted() : [first, last];

  return {
    period,
    day,
    months,
    /** The first day of a new period, until the last one is chosen. */
    anchor,
    choosing,
    choose,
    point,
    /** Move with a key, which also points at the day. */
    go: (next: string) => {
      settle(next);
      point(clamp(next, limits));
    },
    isChosen: (one: string) => (anchor ? one === anchor : one === first || one === last),
    /** From the first to the last day, also while the last one is only pointed at. */
    span: from && to && from < to ? { from, to } : undefined,
    /** Whether there are days to show that way, also after so many more pages. */
    canPage: (by: number, further = 0) => {
      const edge = addMonths(by < 0 ? months[0]! : months.at(-1)!, by * further);
      const next = by < 0 ? addDays(edge, -1) : addMonths(edge, 1);
      // There is no month after December 9999.
      return monthOf(next) !== edge && within(next, by < 0 ? { min: limits.min } : { max: limits.max });
    },
    page: (by: number) => {
      settle(addMonths(day, by), addMonths(month, by));
      point(undefined);
    },
    /** Show another month in this place. */
    show: (pane: number, target: string) => {
      const next = clamp(addMonths(day, monthsBetween(day, target)), limits);
      move({ day: next, month: addMonths(monthOf(next), -pane) });
    },
    pick: (one: string) => {
      if (!within(one, limits)) return;
      if (!period) return onChoose([one]);
      if (anchor) return onChoose([anchor, one].toSorted());
      hold(one);
      point(undefined);
      settle(one);
    },
  };
}
export type CalendarState = ReturnType<typeof useCalendar>;
