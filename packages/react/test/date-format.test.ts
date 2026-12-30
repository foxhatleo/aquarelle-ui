import { expect, test } from "vitest";

import { formatFor, plainDigits } from "../src/forms/date-format.js";
import { fullYear, isFull, typed } from "../src/forms/date-parts.js";

const written = (locale: string) => {
  const { layout, hints } = formatFor(locale);
  return layout.map((piece) => ("part" in piece ? hints[piece.part] : piece.sign)).join("");
};

test("the locale decides the order, the signs and the words of an empty date", () => {
  expect(["en", "en-GB", "de", "fr", "sv", "pl", "ja", "hu"].map(written)).toEqual([
    "mm/dd/yyyy",
    "dd/mm/yyyy",
    "TT.MM.JJJJ",
    "jj/mm/aaaa",
    "åååå-mm-dd",
    "dd.mm.rrrr",
    "年/月/日",
    "éééé. hh. nn.",
  ]);
  // Arabic letters join, so the words stay whole.
  expect(written("ar")).toBe("يوم/الشهر/السنة");
  expect(["ar", "he", "de"].map((locale) => formatFor(locale).direction)).toEqual(["rtl", "ltr", "ltr"]);
});

test("weeks start as in the region of the locale", () => {
  expect(["en", "en-GB", "de", "ja", "ar-EG"].map((locale) => formatFor(locale).weekStart)).toEqual([0, 1, 1, 0, 6]);
});

test("days stay in the Gregorian calendar, in the digits of the locale", () => {
  const day = "2027-03-13";
  expect(formatFor("th").year(day)).toBe("2027");
  expect(formatFor("fa").year(day)).toBe("۲۰۲۷");
  expect(formatFor("ar-SA").digits("13")).toBe("١٣");
  expect(formatFor("en").full(day)).toBe("Saturday, March 13, 2027");
  expect(formatFor("ja").yearFirst).toBe(true);
  expect(formatFor("sv").yearFirst).toBe(false);
});

test("a whole date can arrive in the notation of ISO or of the locale", () => {
  const read = (locale: string, text: string) => formatFor(locale).read(text);
  expect(read("de", "2027-03-13")).toBe("2027-03-13");
  expect(read("de", "13.3.2027")).toBe("2027-03-13");
  expect(read("en", "3/13/2027")).toBe("2027-03-13");
  expect(read("ja", "２０２７年３月１３日")).toBe("2027-03-13");
  expect(read("ar", "١٣/٣/٢٠٢٧")).toBe("2027-03-13");
  for (const text of ["", "13", "13.03", "31.02.2027", "13.3.2027, 14.3.2027"])
    expect(read("de", text)).toBeUndefined();
});

test("a part takes the digits of any keyboard and starts again when it is full", () => {
  expect(plainDigits("١٢ ۱۲ १२ １２")).toBe("12 12 12 12");
  expect(typed("day", "٣")).toBe("3");
  expect(typed("day", "031")).toBe("1");
  expect(typed("day", "32")).toBe("2");
  expect(typed("month", "13")).toBe("3");
  expect(typed("month", "00")).toBe("0");
  expect(typed("year", "20271")).toBe("1");
  expect(typed("day", "")).toBe("");
  // A letter does not erase what is there.
  expect(typed("day", "a")).toBeUndefined();
  expect([isFull("day", "3"), isFull("day", "4"), isFull("month", "1"), isFull("month", "2")]).toEqual([
    false,
    true,
    false,
    true,
  ]);
  expect([isFull("year", "202"), isFull("year", "2027")]).toEqual([false, true]);
});

test("two digits of a year mean the closest one", () => {
  expect(["27", "46", "47", "99", "00"].map((digits) => fullYear(digits, 2026))).toEqual([
    "2027",
    "2046",
    "1947",
    "1999",
    "2000",
  ]);
  expect(fullYear("10", 2095)).toBe("2110");
  expect(["", "7", "202", "2027"].map((digits) => fullYear(digits, 2026))).toEqual(["", "7", "202", "2027"]);
});
