import { expect, test, vi } from "vitest";

import {
  addDays,
  addMonths,
  clamp,
  dayOfWeek,
  monthsBetween,
  readDay,
  today,
  weeksOf,
  within,
} from "../src/forms/calendar-days.js";
import { dayAfterKey } from "../src/forms/calendar-state.js";

// Zones on both sides of UTC, and one that skips an hour at midnight. Node reads the variable again for each date.
const zones = ["UTC", "Pacific/Kiritimati", "Pacific/Pago_Pago", "America/Santiago", "Europe/Berlin"];
test.each(zones)("no day moves in %s", (zone) => {
  vi.stubEnv("TZ", zone);
  try {
    let day = "2026-12-30";
    const seen = new Set<string>();
    for (let count = 0; count < 800; count++) {
      expect(readDay(day)).toBe(day);
      expect(addDays(addDays(day, 1), -1)).toBe(day);
      seen.add(day);
      day = addDays(day, 1);
    }
    expect(seen.size).toBe(800);
    expect(day).toBe("2029-03-09");
    // Today is the day on the reader's wall, also when it is another one in UTC.
    for (const instant of ["2027-03-13T00:30:00Z", "2027-03-13T23:30:00Z"]) {
      vi.useFakeTimers({ now: new Date(instant) });
      const parts = new Intl.DateTimeFormat("sv", { timeZone: zone }).format(new Date(instant));
      expect(today()).toBe(parts);
    }
  } finally {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  }
});

test("text that names no day is not a day", () => {
  for (const text of [undefined, "", "2027-02-29", "2027-13-01", "2027-00-10", "2027-3-1", "0000-01-01"])
    expect(readDay(text)).toBeUndefined();
  expect(readDay("2027-01-02T00:00")).toBeUndefined();
  for (const text of ["2028-02-29", "0001-01-01", "9999-12-31"]) expect(readDay(text)).toBe(text);
});

test("months keep the day, or end with their own last one", () => {
  expect(addMonths("2027-01-31", 1)).toBe("2027-02-28");
  expect(addMonths("2028-01-31", 1)).toBe("2028-02-29");
  expect(addMonths("2028-02-29", 12)).toBe("2029-02-28");
  expect(addMonths("2027-03-31", -1)).toBe("2027-02-28");
  expect(addMonths("2027-01-15", -13)).toBe("2025-12-15");
  expect(monthsBetween("2026-11-30", "2027-02-01")).toBe(3);
});

test("the calendar ends with the years that a date can hold", () => {
  expect(addDays("9999-12-31", 1)).toBe("9999-12-31");
  expect(addDays("0001-01-01", -1)).toBe("0001-01-01");
  expect(addMonths("9999-06-01", 12)).toBe("9999-12-31");
  // Two digits of a year are not those of the last century.
  expect(addDays("0099-12-31", 1)).toBe("0100-01-01");
});

test("a month takes six weeks from the first day of its locale", () => {
  const sunday = weeksOf("2027-03-01", 0);
  expect(sunday).toHaveLength(6);
  expect(sunday[0]![0]).toBe("2027-02-28");
  expect(weeksOf("2027-03-01", 1)[0]![0]).toBe("2027-03-01");
  expect(weeksOf("2027-03-01", 6)[0]![0]).toBe("2027-02-27");
  expect(sunday.flat()).toHaveLength(42);
  expect(new Set(sunday.flat()).size).toBe(42);
  expect(dayOfWeek("2027-03-13", 0)).toBe(6);
});

test("limits include both of their days", () => {
  const limits = { min: "2027-03-05", max: "2027-03-28" };
  expect(["2027-03-04", "2027-03-05", "2027-03-28", "2027-03-29"].map((day) => within(day, limits))).toEqual([
    false,
    true,
    true,
    false,
  ]);
  expect(clamp("2026-01-01", limits)).toBe(limits.min);
  expect(clamp("2028-01-01", limits)).toBe(limits.max);
  expect(clamp("2028-01-01", {})).toBe("2028-01-01");
});

test("keys move as in the date grid of the ARIA guide", () => {
  const move = (key: string, { shiftKey = false, rtl = false, weekStart = 0 } = {}) =>
    dayAfterKey("2027-03-10", { key, shiftKey }, { rtl, weekStart });
  expect(move("ArrowRight")).toBe("2027-03-11");
  expect(move("ArrowRight", { rtl: true })).toBe("2027-03-09");
  expect(move("ArrowLeft", { rtl: true })).toBe("2027-03-11");
  expect(move("ArrowUp")).toBe("2027-03-03");
  expect(move("ArrowDown")).toBe("2027-03-17");
  expect([move("Home"), move("End")]).toEqual(["2027-03-07", "2027-03-13"]);
  expect([move("Home", { weekStart: 1 }), move("End", { weekStart: 1 })]).toEqual(["2027-03-08", "2027-03-14"]);
  expect([move("PageUp"), move("PageDown")]).toEqual(["2027-02-10", "2027-04-10"]);
  expect(move("PageDown", { shiftKey: true })).toBe("2028-03-10");
  expect(move("a")).toBeUndefined();
});
