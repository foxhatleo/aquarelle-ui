"use client";
import { VisuallyHidden } from "@mantine/core";
import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";

import type { CompleteLabels } from "../provider/localization.js";
import { ActionIcon, Button } from "../state/actions.js";
import { Choices } from "./calendar-choices.js";
import { addMonths, monthOf, today, weeksOf, within, type Limits } from "./calendar-days.js";
import { dayAfterKey, useCalendar, type CalendarOptions, type CalendarState, type Choosing } from "./calendar-state.js";
import type { DateFormat } from "./date-format.js";
import { ChevronIcon } from "./date-icons.js";

interface MonthProps {
  calendar: CalendarState;
  format: DateFormat;
  limits: Limits;
  month: string;
  labelledBy: string;
  onDayKey: (event: KeyboardEvent<HTMLElement>) => void;
  onPick: (day: string) => void;
}
function Month({ calendar, format, limits, month, labelledBy, onDayKey, onPick }: MonthProps) {
  const weeks = weeksOf(month, format.weekStart);
  const now = today();
  const { day: current, span } = calendar;
  return (
    <table
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-to-interactive-role -- As in the ARIA guide.
      role="grid"
      aria-labelledby={labelledBy}
      aria-multiselectable={calendar.period || undefined}
      onKeyDown={onDayKey}
      onPointerLeave={() => calendar.point(undefined)}
    >
      <thead>
        <tr>
          {weeks[0]!.map((day) => (
            <th key={day} scope="col" aria-label={format.weekday(day)}>
              {format.narrowWeekday(day)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {weeks.map((week, row) => (
          <tr key={row}>
            {week.map((day, column) => {
              // A day beside the month also appears in its own, which is where focus finds it.
              const inside = monthOf(day) === month;
              const spanned = span && day >= span.from && day <= span.to;
              const chosen = calendar.isChosen(day);
              return (
                <td
                  key={column}
                  tabIndex={inside ? (day === current ? 0 : -1) : undefined}
                  data-autofocus={(inside && day === current) || undefined}
                  aria-label={format.full(day)}
                  aria-selected={chosen || !!spanned}
                  aria-disabled={!within(day, limits) || undefined}
                  aria-current={day === now ? "date" : undefined}
                  data-outside={!inside || undefined}
                  data-chosen={(inside && chosen) || undefined}
                  data-span={
                    inside && spanned ? (day === span.from ? "start" : day === span.to ? "end" : "middle") : undefined
                  }
                  onClick={() => onPick(day)}
                  // A finger touches a day only to choose it.
                  onPointerEnter={(event) => event.pointerType !== "touch" && calendar.point(day)}
                >
                  <span>{format.digits(String(Number(day.slice(8))))}</span>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

interface HeadProps {
  calendar: CalendarState;
  format: DateFormat;
  labels: CompleteLabels["dateField"];
  pane: number;
  idFor: (pane: number, unit: Choosing["unit"]) => string;
  onPage: (by: number) => void;
}
/** The month and the year, which both open a list, between the arrows at the outer sides. */
function Head({ calendar, format, labels, pane, idFor, onPage }: HeadProps) {
  const { months, choosing, choose, canPage } = calendar;
  const arrow = (by: number) => (
    <ActionIcon
      variant="subtle"
      color="neutral"
      size="sm"
      aria-label={by < 0 ? labels.previousMonth : labels.nextMonth}
      disabled={!canPage(by)}
      onClick={() => onPage(by)}
    >
      <ChevronIcon to={by < 0 ? "start" : "end"} />
    </ActionIcon>
  );
  const units = format.yearFirst ? (["year", "month"] as const) : (["month", "year"] as const);
  return (
    <div className="aq-calendar-head">
      <span>{pane === 0 && arrow(-1)}</span>
      {units.map((unit) => {
        const expanded = choosing?.pane === pane && choosing.unit === unit;
        return (
          <Button
            key={unit}
            id={idFor(pane, unit)}
            variant="subtle"
            color="neutral"
            size="compact-sm"
            aria-haspopup="listbox"
            aria-expanded={expanded}
            rightSection={<ChevronIcon to="down" />}
            onClick={() => choose(expanded ? undefined : { pane, unit })}
          >
            {format[unit](months[pane]!)}
          </Button>
        );
      })}
      <span>{pane === months.length - 1 && arrow(1)}</span>
    </div>
  );
}

export interface CalendarProps extends Omit<CalendarOptions, "weekStart"> {
  /** The ID of the words that say what to do, and later what happened. */
  statusId: string;
  format: DateFormat;
  labels: CompleteLabels["dateField"] & Partial<CompleteLabels["dateRange"]>;
}
/** One month, or two for a period where there is room. Keys follow the date grid of the ARIA guide. */
export function Calendar({ statusId, format, labels, ...options }: CalendarProps) {
  const { limits } = options;
  const calendar = useCalendar(options);
  const { months, choosing, choose, anchor } = calendar;
  const id = useId();
  const idFor: HeadProps["idFor"] = (pane, unit) => [id, unit, pane].join("-");
  const root = useRef<HTMLDivElement>(null);
  // What to focus once it is on the page.
  const next = useRef<string>(undefined);
  const focusDay = () => (next.current = 'td[tabindex="0"]');
  useLayoutEffect(() => {
    if (next.current) root.current?.querySelector<HTMLElement>(next.current)?.focus();
    next.current = undefined;
  });
  const [status, say] = useState(labels.chooseStart ?? "");

  function page(by: number) {
    calendar.page(by);
    say(months.map((month) => format.monthAndYear(addMonths(month, by))).join(", "));
    // The arrow is about to be disabled, which would lose the focus.
    if (!calendar.canPage(by, 1)) focusDay();
  }
  function press(event: KeyboardEvent<HTMLElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const day = dayAfterKey(calendar.day, event, { rtl, weekStart: format.weekStart });
    if (day) {
      calendar.go(day);
      focusDay();
    } else if (event.key !== "Enter" && event.key !== " ") return;
    else if (!event.repeat) pick(calendar.day);
    event.preventDefault();
  }
  function pick(day: string) {
    if (!within(day, limits)) return;
    calendar.pick(day);
    if (!calendar.period || anchor) return;
    say(labels.chooseEnd ?? "");
    focusDay();
  }
  function leave() {
    if (choosing) next.current = "#" + CSS.escape(idFor(choosing.pane, choosing.unit));
    choose(undefined);
  }
  return (
    <div ref={root} className="aq-calendar">
      {months.map((month, pane) => (
        <div key={pane}>
          <Head {...{ calendar, format, labels, pane, idFor }} onPage={page} />
          {choosing?.pane === pane ? (
            <Choices
              key={choosing.unit}
              {...{ unit: choosing.unit, month, format, limits }}
              onLeave={leave}
              onPick={(target) => {
                calendar.show(pane, target);
                choose(undefined);
                focusDay();
              }}
            />
          ) : (
            <Month
              {...{ calendar, format, limits, month }}
              labelledBy={idFor(pane, "month") + " " + idFor(pane, "year")}
              onDayKey={press}
              onPick={pick}
            />
          )}
        </div>
      ))}
      <VisuallyHidden component="output" id={statusId}>
        {status}
      </VisuallyHidden>
    </div>
  );
}
