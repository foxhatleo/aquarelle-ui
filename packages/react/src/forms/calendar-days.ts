/**
 * Calendar days as YYYY-MM-DD. They are read and written in UTC, whose days all have 24 hours, so no time zone and no
 * change to summer time can move one. As text they sort by date.
 */
const written = /^\d{4}-\d{2}-\d{2}$/;
export const firstDay = "0001-01-01";
export const lastDay = "9999-12-31";

/** The same day, or undefined for text that names none, such as February 30. */
export function readDay(text: string | undefined) {
  if (!text || !written.test(text) || text < firstDay) return;
  const date = toDate(text);
  return !Number.isNaN(date.valueOf()) && write(date) === text ? text : undefined;
}
/** Midnight in UTC. Format it with `timeZone: "UTC"`. */
export const toDate = (day: string) => new Date(day + "T00:00:00Z");
const write = (date: Date) => date.toISOString().slice(0, 10);

/** The day it is now for the reader. */
export function today() {
  const now = new Date();
  // Read the local calendar, then write it down as a day.
  const day = new Date(0);
  day.setUTCFullYear(now.getFullYear(), now.getMonth(), now.getDate());
  return write(day);
}

function shifted(day: string, change: (date: Date) => void) {
  const date = toDate(day);
  change(date);
  const year = date.getUTCFullYear();
  if (year < 1) return firstDay;
  return year > 9999 ? lastDay : write(date);
}
export const addDays = (day: string, count: number) =>
  shifted(day, (date) => date.setUTCDate(date.getUTCDate() + count));
/** The same day of another month, or its last day when it is shorter. */
export const addMonths = (day: string, count: number) =>
  shifted(day, (date) => {
    const wanted = date.getUTCDate();
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth() + count);
    date.setUTCDate(Math.min(wanted, daysIn(date)));
  });
const daysIn = (date: Date) => {
  const last = new Date(date);
  // Day 0 is the last one of the month before.
  last.setUTCMonth(last.getUTCMonth() + 1, 0);
  return last.getUTCDate();
};

export const monthOf = (day: string) => day.slice(0, 8) + "01";
/** How many months the second day is after the first. */
export const monthsBetween = (from: string, to: string) =>
  (Number(to.slice(0, 4)) - Number(from.slice(0, 4))) * 12 + Number(to.slice(5, 7)) - Number(from.slice(5, 7));

/** How many days `day` is into its week. Weeks start on `start`, where Sunday is 0. */
export const dayOfWeek = (day: string, start: number) => (toDate(day).getUTCDay() - start + 7) % 7;
/** Six weeks around a month. Always as many, so that a calendar keeps its height. */
export function weeksOf(month: string, start: number) {
  const before = dayOfWeek(month, start);
  return Array.from({ length: 6 }, (_, week) =>
    Array.from({ length: 7 }, (_day, column) => addDays(month, week * 7 + column - before)),
  );
}

export interface Limits {
  min?: string | undefined;
  max?: string | undefined;
}
export const within = (day: string, { min, max }: Limits) => !(min && day < min) && !(max && day > max);
export function clamp(day: string, { min, max }: Limits) {
  if (max && day > max) return max;
  return min && day < min ? min : day;
}
