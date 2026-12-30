import type { CompleteLabels } from "../provider/localization.js";

export interface TableLabels {
  /**
   * The search field.
   * @default "Filter rows"
   */
  search?: string;
  /** The number of matching rows, as a plain number like every value here. English reads "1,200 results". */
  count?: (n: number) => string;
  /**
   * Shown when there are no rows and no search term. Applies when other filters exclude every row, too.
   * @default "There are no records to show."
   */
  empty?: string;
  /** Shown when no row matches the search. English reads `No rows match "salt"`. */
  noMatches?: (term: string) => string;
  /**
   * Announced while rows are pending.
   * @default "Loading…"
   */
  loading?: string;
  /**
   * The checkbox that selects the visible rows.
   * @default "Select this page"
   */
  page?: string;
  /** The button that selects every matching row. Without any it is disabled. English reads "Select all 12 matches". */
  all?: (n: number) => string;
  /** The number of selected rows. English reads "3 selected". */
  selected?: (n: number) => string;
  /** Number of selected rows outside the visible page, including filtered results. English reads "2 off this page". */
  hidden?: (n: number) => string;
  /**
   * The button that empties the search field.
   * @default "Clear search"
   */
  resetSearch?: string;
  /**
   * The button to the page before.
   * @default "Previous"
   */
  previous?: string;
  /**
   * The button to the page after.
   * @default "Next"
   */
  next?: string;
  /**
   * The button that deselects every row, also on other pages.
   * @default "Clear selection"
   */
  clear?: string;
  /** The current page. English reads "Page 1 of 3". */
  position?: (page: number, pages: number) => string;
}
/** Functions receive plain numbers, so a translation chooses its own format. English uses the provider's locale. */
export function englishLabels(locale: string): CompleteLabels["dataTable"] {
  const { format } = new Intl.NumberFormat(locale);
  return {
    search: "Filter rows",
    count: (n) => (n === 1 ? "1 result" : format(n) + " results"),
    empty: "There are no records to show.",
    noMatches: (term) => 'No rows match "' + term + '"',
    loading: "Loading…",
    page: "Select this page",
    all: (n) => (n === 1 ? "Select 1 match" : n ? "Select all " + format(n) + " matches" : "Select all"),
    selected: (n) => format(n) + " selected",
    hidden: (n) => format(n) + " off this page",
    resetSearch: "Clear search",
    previous: "Previous",
    next: "Next",
    clear: "Clear selection",
    position: (page, pages) => "Page " + format(page) + " of " + format(pages),
  };
}
