"use client";
import { Input } from "@mantine/core";
import { useMergedRef } from "@mantine/hooks";
import { Fragment, useId, useRef, useState, type MouseEvent, type ReactNode } from "react";

import type { CompleteLabels } from "../provider/localization.js";
import { ActionIcon } from "../state/actions.js";
import { focusOpener, ignoreRepeats } from "../state/focus.js";
import { editedValue, useEarlyInput, useHydrated } from "../state/hydration.js";
import { headedBy, rootProps, splitAria, type RootProps } from "../state/root.js";
import { readDay } from "./calendar-days.js";
import type { CalendarPopover } from "./calendar-popover.js";
import { idList } from "./constraint.js";
import { partsOf, useDateFormat, type DateFormat, type Parts } from "./date-format.js";
import { CalendarIcon } from "./date-icons.js";
import { DateParts, partInputs, typed, useTypedDays } from "./date-parts.js";
import { useFormReset } from "./reset.js";

/** What DateField and DateRange share. */
export interface DateBoxProps {
  /** Help below the label. */
  description?: ReactNode;
  /**
   * Mark the field and let the browser hold back a form without a complete date.
   * @default false
   */
  required?: boolean | undefined;
  /**
   * Disable the field and leave it out of a submitted form.
   * @default false
   */
  disabled?: boolean | undefined;
  /** The earliest day to choose, as YYYY-MM-DD. */
  min?: string | undefined;
  /** The latest day to choose, as YYYY-MM-DD. */
  max?: string | undefined;
}
interface BoxDate {
  day: string;
  /** Added to the ID of the field, for a date after the first. */
  suffix: string;
  /** Submitted under this name. */
  name: string | undefined;
  /** Tells the dates of a period apart. */
  label?: string;
  min?: string | undefined;
  invalid: boolean;
}
type Props = DateBoxProps &
  RootProps<HTMLDivElement> & {
    label: string;
    error: ReactNode;
    labels: CompleteLabels["dateField"] & Partial<CompleteLabels["dateRange"]>;
    dates: readonly BoxDate[];
    onDays: (days: string[]) => void;
    onReset: () => void;
  };

/** What the reader typed into the server's markup, or undefined for a date that was left alone. */
function earlyParts(id: string, day: string, format: DateFormat): Parts | undefined {
  const parts = { ...partsOf(day) };
  let first = true;
  let changed = false;
  for (const piece of format.layout) {
    if (!("part" in piece)) continue;
    const { part } = piece;
    const text = editedValue(first ? id : `${id}-${part}`);
    first = false;
    if (text === undefined) continue;
    const whole = format.read(text);
    if (whole) return partsOf(whole);
    parts[part] = typed(part, text) ?? parts[part];
    changed = true;
  }
  return changed ? parts : undefined;
}
/** Why the browser should hold back a form, in place of the limits that its own date fields check. */
function problemOf(date: BoxDate, parts: Parts, format: DateFormat, { max: latest, labels }: Props) {
  const day = readDay(date.day);
  const max = readDay(latest);
  if (!day) return parts.day && parts.month && parts.year.length === 4 ? labels.noSuchDay : "";
  const min = readDay(date.min);
  if (min && day < min) return labels.tooEarly(format.long(min));
  return max && day > max ? labels.tooLate(format.long(max)) : "";
}
function inWords(dates: readonly BoxDate[], format: DateFormat, empty: string) {
  const known = dates.filter(({ day }) => readDay(day));
  if (!known.length) return empty;
  const [first, last] = [known[0]!.day, known.at(-1)!.day];
  if (known.length === dates.length && first <= last)
    return known.length > 1 ? format.range(first, last) : format.full(first);
  return known.map(({ day, label }) => [label, format.long(day)].join(" ")).join(", ");
}
/** A press beside the numbers belongs to the closest part, as in the browser's own fields. */
function focusClosest(event: MouseEvent<HTMLElement>) {
  if (event.target instanceof Element && event.target.closest("input, button")) return;
  event.preventDefault();
  const distance = (input: HTMLElement) => {
    const { left, right } = input.getBoundingClientRect();
    return Math.abs((left + right) / 2 - event.clientX);
  };
  partInputs(event.currentTarget)
    .toSorted((a, b) => distance(a) - distance(b))[0]
    ?.focus();
}

let loaded: typeof CalendarPopover | undefined;
/** The panel is larger than the field, and a date that is typed never needs it. */
async function loadCalendar() {
  loaded ??= (await import("./calendar-popover.js")).CalendarPopover;
  return loaded;
}
// The pointer or the focus on a field comes some time before a press. A failure waits for that press.
const prepare = () => void loadCalendar().catch(() => {});

/** One box for one date or for both dates of a period, with one calendar. */
export function DateBox(props: Props) {
  const { label, error, labels, dates, onDays, onReset, ...others } = props;
  const { description, required = false, disabled = false, min, max, id, ref, ...rest } = others;
  const [aria, attributes] = splitAria(rest);
  const format = useDateFormat();
  const days = dates.map(({ day }) => day);
  const { parts, edit, clear } = useTypedDays(days, onDays);
  const fallback = useId();
  // The public ID stays on the first part, where labels and error links expect it.
  const own = (name: string) => fallback + "-" + name;
  const idOf = (date: BoxDate) => (id ?? fallback) + date.suffix;
  useEarlyInput(() => {
    const early = dates.map((date) => earlyParts(idOf(date), date.day, format));
    return early.some(Boolean) ? early : undefined;
  }, edit);
  const root = useRef<HTMLDivElement>(null);
  const merged = useMergedRef(root, ref);
  useFormReset(root, () => {
    clear();
    onReset();
  });

  // Node and browsers write a period with different spaces. React would build the page again, without what was typed.
  const hydrated = useHydrated();
  const field = useRef<HTMLDivElement>(null);
  const [Panel, keepPanel] = useState(() => loaded);
  // Which date the calendar starts at, while it is open.
  const [active, open] = useState<number>();
  const opened = active !== undefined && !disabled;
  const opener = useRef<HTMLElement>(null);
  function show() {
    // Without a connection the date can still be typed.
    loadCalendar().then(
      (panel) => keepPanel(() => panel),
      () => open(undefined),
    );
    opener.current = document.activeElement as HTMLElement | null;
    const typing = Array.from(field.current?.querySelectorAll(".aq-date") ?? []).findIndex((date) =>
      date.contains(opener.current),
    );
    open(Math.max(typing, 0));
  }
  function choose(chosen: string[]) {
    // The second half of a double click or a held Enter must not open the calendar again.
    ignoreRepeats();
    opener.current?.focus();
    open(undefined);
    edit(chosen.map(partsOf));
  }

  return (
    <Input.Wrapper
      {...rootProps("aq-dates", attributes)}
      ref={merged}
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- Engines place a legend differently in a grid.
      role="group"
      id={own("group")}
      labelElement="div"
      labelProps={{ onClick: () => partInputs(root.current)[0]?.focus() }}
      label={label}
      required={required}
      description={description}
      error={error}
      {...headedBy(own("group-label"), aria)}
      aria-describedby={idList(aria["aria-describedby"], !!description && own("group-description"))}
    >
      {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- The parts inside answer the keyboard. */}
      <div
        ref={field}
        className="aq-date-box"
        onPointerEnter={prepare}
        onFocus={prepare}
        onMouseDown={focusClosest}
        onKeyDown={(event) => {
          if (event.key !== "ArrowDown" || !event.altKey) return;
          event.preventDefault();
          show();
        }}
        onBlur={({ currentTarget, relatedTarget: next }) => {
          const panel = document.getElementById(own("calendar-dropdown"));
          if (next && !currentTarget.contains(next) && !panel?.contains(next)) open(undefined);
        }}
      >
        <Input
          component="div"
          multiline
          withAria={false}
          error={!!error}
          disabled={disabled}
          rightSectionPointerEvents="all"
          rightSection={
            <ActionIcon
              id={own("button")}
              variant="subtle"
              color="neutral"
              size="sm"
              disabled={disabled}
              aria-label={labels.calendar}
              aria-describedby={own("value")}
              aria-haspopup="dialog"
              aria-expanded={opened}
              aria-controls={opened ? own("calendar-dropdown") : undefined}
              onClick={(event) => {
                focusOpener(event);
                if (opened) open(undefined);
                else show();
              }}
            >
              <CalendarIcon />
            </ActionIcon>
          }
        >
          {dates.map((date, index) => (
            <Fragment key={index}>
              {index > 0 && <span aria-hidden>–</span>}
              <DateParts
                id={idOf(date)}
                format={format}
                parts={parts[index]!}
                onEdit={(next) => edit(dates.map((_, at) => (at === index ? next : undefined)))}
                labelledBy={own(date.label ? "name" + index : "group-label")}
                describedBy={date.invalid ? own("group-error") : undefined}
                invalid={date.invalid}
                required={required}
                disabled={disabled}
                empty={labels.empty}
                problem={problemOf(date, parts[index]!, format, props)}
              />
            </Fragment>
          ))}
        </Input>
      </div>
      {Panel && (
        <Panel
          id={own("calendar")}
          opened={opened}
          onClose={() => open(undefined)}
          field={field}
          labelledBy={[own("group-label"), own("button")]}
          statusId={own("status")}
          format={format}
          labels={labels}
          days={days}
          active={active ?? 0}
          limits={{ min: readDay(min), max: readDay(max) }}
          onChoose={choose}
        />
      )}
      {dates.map(
        (date, index) =>
          date.label && (
            <span key={index} hidden id={own("name" + index)}>
              {date.label}
            </span>
          ),
      )}
      {/* The button says it, also when the focus returns from the calendar. */}
      <span hidden id={own("value")}>
        {hydrated && inWords(dates, format, labels.empty)}
      </span>
      {dates.map(
        ({ name, day }) => name && <input key={name} type="hidden" name={name} value={day} disabled={disabled} />,
      )}
    </Input.Wrapper>
  );
}
