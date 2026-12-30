import { useMemo } from "react";

import { useLocale } from "../provider/localization.js";
import { readDay, toDate } from "./calendar-days.js";

export type PartName = "day" | "month" | "year";
/** What a date field shows, in the order of the locale. The digits are those of ASCII. */
export type Parts = Record<PartName, string>;
const partNames: readonly PartName[] = ["day", "month", "year"];
const isPart = (type: string): type is PartName => (partNames as string[]).includes(type);

export interface DateFormat {
  /** The parts and the signs between them, in the order in which they are read. */
  layout: ({ part: PartName } | { sign: string })[];
  /** Which way the parts run. Hebrew writes a date from left to right, and Arabic from right to left. */
  direction: "ltr" | "rtl";
  /** Such as "Tag" in German. */
  names: Parts;
  /** What an empty part shows, such as "TT" in German. */
  hints: Parts;
  /** 0 for Sunday. */
  weekStart: number;
  /** Write ASCII digits as the locale does. */
  digits: (text: string) => string;
  /** The day that a complete date names, in the notation of ISO or of the locale. */
  read: (text: string) => string | undefined;
  /** Such as "Saturday, March 13, 2027". */
  full: (day: string) => string;
  /** Such as "March 13 – 15, 2027". */
  range: (start: string, end: string) => string;
  long: (day: string) => string;
  month: (day: string) => string;
  year: (day: string) => string;
  monthAndYear: (day: string) => string;
  /** Whether the year comes first there, as in Japanese. */
  yearFirst: boolean;
  weekday: (day: string) => string;
  narrowWeekday: (day: string) => string;
}

/** TypeScript does not know this method yet. Unicode counts Monday as 1 and Sunday as 7. */
type WeekLocale = Intl.Locale & { getWeekInfo?: () => { firstDay: number } };
const weekStartOf = (locale: string) => ((new Intl.Locale(locale) as WeekLocale).getWeekInfo?.().firstDay ?? 1) % 7;

const arabicMark = "\u200f";
// Letters that stand alone well. Other scripts join them or need the whole word.
const alphabet = /^[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}]/u;
function hintOf(name: string, part: PartName) {
  return alphabet.test(name) ? [...name][0]!.repeat(part === "year" ? 4 : 2) : name;
}

const perPart = (value: (part: PartName) => string): Parts => ({
  day: value("day"),
  month: value("month"),
  year: value("year"),
});

// Keyboards in Arabic, Persian, Hindi, Bengali, Thai and Burmese, and the wide digits of a Japanese one.
const zeros = [0x660, 0x6f0, 0x966, 0x9e6, 0xe50, 0x1040, 0xff10];
/** Digits of any common keyboard as ASCII. Everything else stays. */
export const plainDigits = (text: string) =>
  text.replaceAll(/\p{Nd}/gu, (digit) => {
    const code = digit.codePointAt(0)!;
    const zero = zeros.find((start) => code >= start && code < start + 10);
    return zero === undefined ? digit : String(code - zero);
  });

/** A date that was pasted or filled in as a whole, in the notation of ISO or in the order of the locale. */
function readWhole(text: string, order: readonly PartName[]) {
  const [first, second, third, ...more] = plainDigits(text).match(/\d+/g) ?? [];
  if (!first || !second || !third || more.length) return;
  const given = [first, second, third];
  const names: readonly PartName[] = first.length === 4 ? ["year", "month", "day"] : order;
  return dayOf(perPart((part) => given[names.indexOf(part)]!));
}

export const emptyParts: Parts = { day: "", month: "", year: "" };
export function partsOf(day: string): Parts {
  const known = readDay(day);
  return known ? { year: known.slice(0, 4), month: known.slice(5, 7), day: known.slice(8) } : emptyParts;
}
/** The day that the parts name, once the year has all its digits. */
export const dayOf = ({ day, month, year }: Parts) =>
  readDay(`${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`);

function dateFormat(locale: string): DateFormat {
  // Values are days of the Gregorian calendar, whatever the locale would choose for itself.
  const style = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { calendar: "gregory", timeZone: "UTC", ...options });
  const write = (options: Intl.DateTimeFormatOptions) => {
    const format = style(options);
    return (day: string) => format.format(toDate(day));
  };
  const pieces = style({ day: "2-digit", month: "2-digit", year: "numeric" })
    .formatToParts(toDate("2027-11-22"))
    .filter(({ type }) => isPart(type) || type === "literal");
  const layout = pieces
    .map(({ type, value }) => (isPart(type) ? { part: type } : { sign: value.replaceAll(arabicMark, "") }))
    .filter((piece) => "part" in piece || piece.sign !== "");
  const words = new Intl.DisplayNames(locale, { type: "dateTimeField" });
  const names = perPart((part) => words.of(part) ?? part);
  const counter = new Intl.NumberFormat(locale, { useGrouping: false });
  const own = Array.from({ length: 10 }, (_, digit) => counter.format(digit));
  const long = style({ dateStyle: "long" });
  const title = style({ month: "long", year: "numeric" });
  return {
    layout,
    direction: pieces.some(({ value }) => value.includes(arabicMark)) ? "rtl" : "ltr",
    names,
    hints: perPart((part) => hintOf(names[part], part)),
    weekStart: weekStartOf(locale),
    digits: (text) => text.replaceAll(/\d/g, (digit) => own[Number(digit)]!),
    read: (text) =>
      readWhole(
        text,
        layout.flatMap((piece) => ("part" in piece ? [piece.part] : [])),
      ),
    full: write({ dateStyle: "full" }),
    long: (day) => long.format(toDate(day)),
    range: (start, end) => long.formatRange(toDate(start), toDate(end)),
    month: write({ month: "long" }),
    year: write({ year: "numeric" }),
    monthAndYear: (day) => title.format(toDate(day)),
    yearFirst: title.formatToParts(0).find(({ type }) => isPart(type))?.type === "year",
    weekday: write({ weekday: "long" }),
    narrowWeekday: write({ weekday: "narrow" }),
  };
}

// Making the formatters takes a few milliseconds, and a form can hold many dates.
const formats = new Map<string, DateFormat>();
export function formatFor(locale: string) {
  const known = formats.get(locale);
  if (known) return known;
  const format = dateFormat(locale);
  formats.set(locale, format);
  return format;
}
export function useDateFormat() {
  const locale = useLocale();
  return useMemo(() => formatFor(locale), [locale]);
}
