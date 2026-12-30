import type { ReactNode } from "react";
export interface Column<T> {
  /** Identifies the column in `query.sort`. */
  id: string;
  /** The header of the column. */
  label: string;
  /** Used to sort and search, and shown unless `render` is set. Null, undefined and NaN are missing values. */
  value: (row: T) => string | number | null | undefined;
  /** What the cell shows instead of its `value`. */
  render?: (row: T) => ReactNode;
  /** The text a local search looks through instead of `value`. Use it when `render` shows something else. */
  searchValue?: (row: T) => string;
  /** Order two local rows from first to last when ascending. Rows without a `value` stay last either way. */
  compare?: (a: T, b: T) => number;
  /**
   * Let readers sort by this column.
   * @default false
   */
  sortable?: boolean;
  /**
   * How the header and the cells line up. Use "end" for figures to compare, not for years or codes. It keeps them on the
   * right in right-to-left pages too, because digits run from left to right in Arabic and Hebrew as well.
   * @default "start"
   */
  align?: "start" | "end";
  /**
   * Keep the text of the column on one line, for dates and codes.
   * @default false
   */
  nowrap?: boolean;
  /** A CSS length such as "8rem", which keeps the column in place while its content changes. Content can widen it. */
  width?: string;
  /**
   * Names each row for screen readers. While no column sets this, the first one does. Set it to false there for no name.
   * @default index === 0
   */
  rowHeader?: boolean;
}
export interface TableQuery {
  /** The search term. Spaces around it do not count. */
  search: string;
  /** The first page is 1. */
  page: number;
  /** Null keeps the order in which the rows arrive. */
  sort: {
    /** The `id` of the column. */
    id: string;
    /** Rows without a value stay last either way. */
    direction: "ascending" | "descending";
  } | null;
}
/** The first page without a search, in the order in which the rows arrive. */
export const initialQuery: TableQuery = { search: "", page: 1, sort: null };
export interface TableResult<T> {
  /** The rows of the current page. */
  rows: readonly T[];
  /**
   * The number of matching rows on all pages. Leave it out until the first result arrives.
   * @default undefined
   */
  total?: number;
}
type Value = string | number | null | undefined;
const isMissing = (value: Value) => value === null || value === undefined || Number.isNaN(value);
/** The text of a value in a cell and for a search. */
export const textOf = (value: Value) => (isMissing(value) ? "" : String(value));
// Marks outside this range, such as Japanese voicing marks, make a different letter. Compose what is left again so a
// base letter does not match the start of another one.
function searchText(text: string, locale: string, matchAccents: boolean) {
  const lower = text.toLocaleLowerCase(locale);
  return (matchAccents ? lower : lower.normalize("NFD").replace(/[\u0300-\u036f]/g, "")).normalize("NFC");
}
function sortRows<T>(rows: readonly T[], { value, compare }: Column<T>, sign: 1 | -1, locale: string) {
  // Creating a collator or reading a value for every comparison would be slow.
  const collator = new Intl.Collator(locale, { numeric: true });
  const order = (x: Value, y: Value) =>
    typeof x === "number" && typeof y === "number" ? x - y : collator.compare(String(x), String(y));
  const present: { row: T; key: Value }[] = [];
  const missing: T[] = [];
  for (const row of rows) {
    const key = value(row);
    if (isMissing(key)) missing.push(row);
    else present.push({ row, key });
  }
  present.sort((a, b) => sign * (compare ? compare(a.row, b.row) : order(a.key, b.key)));
  return [...present.map(({ row }) => row), ...missing];
}
/** Filter, sort and page local rows the way DataTable does. */
export function queryRows<T>(
  rows: readonly T[],
  columns: readonly Column<T>[],
  query: TableQuery,
  pageSize: number,
  {
    locale = "en",
    matchAccents = false,
  }: {
    /**
     * The language of the sort order and of upper and lower case. DataTable uses the provider's.
     * @default "en"
     */
    locale?: string;
    /**
     * Search for accents as typed. Otherwise "cafe" also finds "café".
     * @default false
     */
    matchAccents?: boolean;
  } = {},
) {
  const fold = (text: string) => searchText(text, locale, matchAccents);
  const term = fold(query.search.trim());
  const matches = term
    ? rows.filter((row) =>
        columns.some((column) => fold(column.searchValue?.(row) ?? textOf(column.value(row))).includes(term)),
      )
    : rows;
  const column = columns.find((c) => c.id === query.sort?.id);
  const ordered = column ? sortRows(matches, column, query.sort?.direction === "descending" ? -1 : 1, locale) : matches;
  const size = Math.max(1, Math.floor(pageSize) || 1);
  const pages = Math.max(1, Math.ceil(matches.length / size));
  const page = Math.max(1, Math.min(Math.floor(query.page) || 1, pages));
  return {
    /** The rows of the page, in the order of the query. */
    rows: ordered.slice((page - 1) * size, page * size),
    /** Every row that matches the search, on all pages and in the order given. */
    matches,
    /** The page of these rows. A query past the end gets the last one. */
    page,
    /** The number of pages, at least 1. */
    pages,
    /** The number of matching rows on all pages. */
    total: matches.length,
  };
}
