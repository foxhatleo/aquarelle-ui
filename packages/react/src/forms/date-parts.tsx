"use client";
import { useRef, useState, type KeyboardEvent } from "react";

import { today } from "./calendar-days.js";
import { idList, useConstraint } from "./constraint.js";
import { dayOf, partsOf, plainDigits, type DateFormat, type PartName, type Parts } from "./date-format.js";

const highest: Record<PartName, number> = { day: 31, month: 12, year: 9999 };
const lengths: Record<PartName, number> = { day: 2, month: 2, year: 4 };

/** What a part holds after its field changed to this text. Undefined when the text has nothing for it. */
export function typed(part: PartName, text: string) {
  const digits = plainDigits(text).replaceAll(/\D/g, "");
  if (text && !digits) return;
  // A digit that no longer fits starts the part again.
  const next = digits.length > lengths[part] ? digits.slice(lengths[part]) : digits;
  if (Number(next) > highest[part]) return next.slice(-1);
  return /^0+$/.test(next) ? "0" : next;
}
/** No further digit fits, such as after a 4 for the day. */
export const isFull = (part: PartName, digits: string) =>
  digits.length === lengths[part] || (part !== "year" && Number(digits) * 10 > highest[part]);

/** A year of two digits is the closest one, up to 20 years ahead. */
export function fullYear(digits: string, now = Number(today().slice(0, 4))) {
  if (digits.length !== 2) return digits;
  const year = now - (now % 100) + Number(digits);
  if (year > now + 20) return String(year - 100);
  return String(year <= now - 80 ? year + 100 : year);
}
function stepped(part: PartName, digits: string, by: number) {
  if (!Number(digits)) return partsOf(today())[part];
  const next = Number(digits) + by;
  if (part === "year") return String(Math.min(Math.max(next, 1), highest.year)).padStart(4, "0");
  // After the last one comes the first.
  return String(next < 1 ? highest[part] : next > highest[part] ? 1 : next).padStart(2, "0");
}

interface Draft {
  parts: Parts;
  /** The value that these parts ask for. */
  value: string;
  /** The value before, which stays when the owner refuses. */
  before: string;
}
/**
 * Keep what is typed while it is not a complete date. The value is empty then, as in the browser's own fields. The
 * application hears once about an edit, however many of the days it changes.
 */
export function useTypedDays(days: readonly string[], onDays: (days: string[]) => void) {
  const [drafts, keep] = useState<readonly (Draft | undefined)[]>([]);
  const live = days.map((day, index) => {
    const draft = drafts[index];
    // Otherwise the owner chose something else in the meantime.
    return draft && (day === draft.value || day === draft.before) ? draft : undefined;
  });
  if (live.some((draft, index) => draft !== drafts[index])) keep(live);
  const parts = days.map((day, index) => {
    const draft = live[index];
    return draft?.value === day ? draft.parts : partsOf(day);
  });
  const edit = (changes: readonly (Parts | undefined)[]) => {
    const next = days.map((day, index) => (changes[index] ? (dayOf(changes[index]) ?? "") : day));
    keep(
      days.map((before, index) => {
        const changed = changes[index];
        return changed ? { parts: changed, value: next[index]!, before } : live[index];
      }),
    );
    if (next.some((day, index) => day !== days[index])) onDays(next);
  };
  return { parts, edit, clear: () => keep([]) };
}

export const partInputs = (scope: Element | null | undefined) =>
  Array.from(scope?.querySelectorAll<HTMLInputElement>("input[role=spinbutton]") ?? []);
function moveFrom(input: HTMLInputElement, scope: string, by: number) {
  const inputs = partInputs(input.closest(scope));
  inputs[inputs.indexOf(input) + by]?.focus();
}

export interface DatePartsProps {
  /** The ID of the first part. The others add their name. */
  id: string;
  format: DateFormat;
  parts: Parts;
  onEdit: (parts: Parts) => void;
  /** The elements that name the date. */
  labelledBy: string | undefined;
  describedBy?: string | undefined;
  invalid: boolean;
  required: boolean;
  disabled: boolean;
  /** Read out for a part without a number. */
  empty: string;
  /** Why the browser should hold back the form. */
  problem: string;
}
/** One date that is typed part by part, in the order and the digits of the locale. */
export function DateParts(props: DatePartsProps) {
  const { id, format, parts, onEdit, disabled, required, invalid, problem } = props;
  const [active, activate] = useState<PartName>();
  // An input method shows text that is not final. Changing the field would interrupt it.
  const [composed, compose] = useState<string>();
  const first = useRef<HTMLInputElement>(null);
  useConstraint(first, problem);
  const order = format.layout.flatMap((piece) => ("part" in piece ? [piece.part] : []));
  const filled = order.filter((part) => parts[part]).length;

  function change(input: HTMLInputElement, part: PartName) {
    const whole = format.read(input.value);
    if (whole) return onEdit(partsOf(whole));
    const next = typed(part, input.value);
    if (next === undefined) return;
    onEdit({ ...parts, [part]: next });
    if (isFull(part, next)) moveFrom(input, ".aq-date", 1);
  }
  function press(event: KeyboardEvent<HTMLInputElement>, part: PartName) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) return;
    const input = event.currentTarget;
    const forward = format.direction === "rtl" ? "ArrowLeft" : "ArrowRight";
    const step = { ArrowUp: 1, ArrowDown: -1 }[event.key];
    if (step) onEdit({ ...parts, [part]: stepped(part, parts[part], step) });
    else if (event.key === "ArrowLeft" || event.key === "ArrowRight")
      moveFrom(input, ".aq-date-box", event.key === forward ? 1 : -1);
    else if (event.key === "Backspace" && !input.value) moveFrom(input, ".aq-date", -1);
    else if (/^[/.,\- ]$/.test(event.key)) moveFrom(input, ".aq-date", parts[part] ? 1 : 0);
    else return;
    event.preventDefault();
  }
  function leave(input: HTMLInputElement, part: PartName) {
    activate(undefined);
    compose(undefined);
    // The digit that filled the part moves the focus before React renders it, so ask the field.
    const digits = plainDigits(input.value);
    const year = fullYear(digits);
    if (part === "year" && year !== digits) onEdit({ ...parts, year });
  }
  const select = (event: { currentTarget: HTMLInputElement }) => event.currentTarget.select();
  const shown = (part: PartName) => {
    if (part === active && composed !== undefined) return composed;
    const digits = parts[part];
    return format.digits(part === active || !digits ? digits : digits.padStart(lengths[part], "0"));
  };
  const spoken = (part: PartName) => {
    if (!parts[part]) return props.empty;
    const month = part === "month" && Number(parts.month);
    return month ? format.month(`2024-${parts.month.padStart(2, "0")}-01`) : shown(part);
  };

  return (
    <span className="aq-date" dir={format.direction} data-invalid={invalid || undefined}>
      {format.layout.map((piece, index) => {
        if ("sign" in piece)
          return (
            <span key={index} aria-hidden data-quiet={!filled || undefined}>
              {piece.sign}
            </span>
          );
        const { part } = piece;
        const partId = part === order[0] ? id : `${id}-${part}`;
        return (
          // The hidden copy of the text gives the field its width.
          <span key={index} className="aq-date-part" data-text={shown(part) || format.hints[part]}>
            <input
              ref={part === order[0] ? first : undefined}
              id={partId}
              role="spinbutton"
              inputMode="numeric"
              autoComplete="off"
              size={1}
              aria-label={format.names[part]}
              aria-labelledby={idList(props.labelledBy, partId)}
              aria-describedby={props.describedBy}
              aria-invalid={invalid || undefined}
              aria-valuemin={1}
              aria-valuemax={highest[part]}
              aria-valuenow={parts[part] ? Number(parts[part]) : undefined}
              aria-valuetext={spoken(part)}
              // A date that was begun has to be finished. The browser says so in its own words.
              required={required || (filled > 0 && filled < order.length)}
              disabled={disabled}
              placeholder={format.hints[part]}
              value={shown(part)}
              onChange={(event) => {
                if ((event.nativeEvent as InputEvent).isComposing) compose(event.currentTarget.value);
                else change(event.currentTarget, part);
              }}
              onCompositionEnd={(event) => {
                compose(undefined);
                change(event.currentTarget, part);
              }}
              onKeyDown={(event) => press(event, part)}
              onFocus={(event) => {
                activate(part);
                select(event);
              }}
              // A click puts the caret between two digits.
              onClick={select}
              onBlur={(event) => leave(event.currentTarget, part)}
            />
          </span>
        );
      })}
    </span>
  );
}
