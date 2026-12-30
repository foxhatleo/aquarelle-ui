import { expect, test } from "vitest";

import { initialQuery, queryRows } from "../src/data/query.js";
test("local order, filter and page boundaries preserve the source", () => {
  const rows = [12, 5, 17, 1, 18];
  const out = queryRows(
    rows,
    [{ id: "n", label: "Depth", value: (n) => n }],
    { ...initialQuery, search: "1", sort: { id: "n", direction: "descending" }, page: 3 },
    2,
  );
  expect(out).toMatchObject({ page: 2, pages: 2, total: 4, rows: [12, 1] });
  expect(rows).toEqual([12, 5, 17, 1, 18]);
});

const station = [{ id: "name", label: "Station", value: (name: string) => name }];
const sorted = { ...initialQuery, sort: { id: "name", direction: "ascending" } } as const;
test("local order follows the language", () => {
  const rows = ["Ängelholm", "Zuiderzee", "Alster 10", "Alster 9"];
  expect(queryRows(rows, station, sorted, 10).rows).toEqual(["Alster 9", "Alster 10", "Ängelholm", "Zuiderzee"]);
  expect(queryRows(rows, station, sorted, 10, { locale: "sv" }).rows.at(-1)).toBe("Ängelholm");
});

test("local search ignores accents unless they must match", () => {
  const find = (rows: string[], search: string, options?: Parameters<typeof queryRows>[4]) =>
    queryRows(rows, station, { ...initialQuery, search }, 10, options).rows;
  const cafes = ["Café Zürich", "Cafe\u0301 Lund", "Cafe Bern"];
  expect(find(cafes, "cafe")).toEqual(cafes);
  expect(find(cafes, "CAFÉ")).toEqual(cafes);
  expect(find(cafes, "cafe", { matchAccents: true })).toEqual(["Cafe Bern"]);
  // The same letter can be stored as one character or two.
  expect(find(cafes, "café", { matchAccents: true })).toEqual(["Café Zürich", "Cafe\u0301 Lund"]);
  expect(find(["İstanbul", "Iğdır"], "istanbul")).toEqual(["İstanbul"]);
  expect(find(["İstanbul", "Iğdır"], "ığ", { locale: "tr" })).toEqual(["Iğdır"]);
  // Marks outside the Latin range change the word, not its accent.
  for (const options of [{}, { matchAccents: true }]) {
    expect(find(["がっこう", "かい"], "か", options)).toEqual(["かい"]);
    expect(find(["한국", "하늘"], "하", options)).toEqual(["하늘"]);
    expect(find(["की", "का"], "की", options)).toEqual(["की"]);
  }
});

test("missing values come last in both directions", () => {
  const depths = [3, Number.NaN, 1, null, 5, undefined, 2];
  const column = { id: "depth", label: "Depth", value: (n: (typeof depths)[number]) => n };
  const order = (direction: "ascending" | "descending", compare?: (a: unknown, b: unknown) => number) =>
    queryRows(
      depths,
      [{ ...column, ...(compare && { compare }) }],
      { ...initialQuery, sort: { id: "depth", direction } },
      10,
    ).rows;
  expect(order("ascending")).toEqual([1, 2, 3, 5, Number.NaN, null, undefined]);
  expect(order("descending")).toEqual([5, 3, 2, 1, Number.NaN, null, undefined]);
  // A comparison never has to deal with them.
  const odd = (a: unknown, b: unknown) => {
    for (const depth of [a, b]) if (!depth) throw Error("Missing value");
    return (Number(b) % 2) - (Number(a) % 2) || Number(a) - Number(b);
  };
  expect(order("ascending", odd)).toEqual([1, 3, 5, 2, Number.NaN, null, undefined]);
  expect(order("descending", odd)).toEqual([2, 5, 3, 1, Number.NaN, null, undefined]);
});

test("a search looks at what a cell shows and not at missing values", () => {
  const visits = ["2027-03-12", "2027-04-02", null];
  const shown = (visit: string | null) => (visit === "2027-03-12" ? "12 Mar 2027" : visit ? "2 Apr 2027" : "");
  const find = (search: string, searchValue?: typeof shown) =>
    queryRows(
      visits,
      [{ id: "visit", label: "Visit", value: (visit) => visit, ...(searchValue && { searchValue }) }],
      { ...initialQuery, search },
      10,
    ).rows;
  expect(find("mar", shown)).toEqual(["2027-03-12"]);
  expect(find("-03-", shown)).toEqual([]);
  expect(find("-03-")).toEqual(["2027-03-12"]);
  expect(find("null")).toEqual([]);
});

test("sorting reads each value once", () => {
  let reads = 0;
  const rows = Array.from({ length: 200 }, (_, index) => "Visit " + ((index * 37) % 200));
  const column = {
    id: "name",
    label: "Visit",
    value: (name: string) => {
      reads++;
      return name;
    },
  };
  const { rows: found } = queryRows(rows, [column], sorted, 3);
  expect(found).toEqual(["Visit 0", "Visit 1", "Visit 2"]);
  expect(reads).toBe(rows.length);
});
