import { useMemo } from "react";

import { useLabels, useLocale, type CompleteLabels, type Labels } from "../provider/localization.js";

/** The words of a date and its calendar. The names of days, months and years follow the provider's `locale`. */
export interface DateFieldLabels {
  /**
   * The button that opens the calendar.
   * @default "Calendar"
   */
  calendar?: string;
  /**
   * The arrow to earlier days.
   * @default "Previous month"
   */
  previousMonth?: string;
  /**
   * The arrow to later days.
   * @default "Next month"
   */
  nextMonth?: string;
  /**
   * Read out for a date that is not set.
   * @default "No date set"
   */
  empty?: string;
  /**
   * What the browser says about a day such as February 30.
   * @default "This date does not exist."
   */
  noSuchDay?: string;
  /** What the browser says about a date before the first one allowed. English reads "Choose March 1, 2027 or later." */
  tooEarly?: (date: string) => string;
  /** What the browser says about a date after the last one allowed. English reads "Choose April 30, 2027 or earlier." */
  tooLate?: (date: string) => string;
}
/** The words that only a period has. It takes the others from `dateField`. */
export interface DateLabels {
  /**
   * The name of the first date.
   * @default "From"
   */
  start?: string;
  /**
   * The name of the last date.
   * @default "Through"
   */
  end?: string;
  /**
   * Read out for a date that is not set.
   * @default "No date set"
   */
  empty?: string;
  /**
   * Read out when the calendar opens.
   * @default "Choose the first day."
   */
  chooseStart?: string;
  /**
   * Read out once the calendar has the first day.
   * @default "Choose the last day."
   */
  chooseEnd?: string;
}
export interface ChoiceLabels {
  /**
   * The search field.
   * @default "Search"
   */
  search?: string;
  /**
   * How many choices are ready, and how many of them are on the page. English reads "5 choices" or "Showing 8 of 300.
   * Keep typing to narrow the list."
   */
  count?: (shown: number, total: number) => string;
  /** The selection while the results leave it out. English reads "Selected East Pier". */
  selected?: (name: string) => string;
  /**
   * Shown instead of `selected` when nothing supplies a name.
   * @default "Selection name unavailable"
   */
  unavailable?: string;
  /**
   * The status when the search finds no choice.
   * @default "No matches"
   */
  noMatches?: string;
  /**
   * The status while choices load.
   * @default "Loading…"
   */
  loading?: string;
  /**
   * The status when the choices did not load.
   * @default "Could not load choices."
   */
  failure?: string;
  /**
   * The button that loads the choices again after a failure.
   * @default "Retry"
   */
  retry?: string;
  /**
   * The button below the list that shows more of the choices.
   * @default "Show more"
   */
  more?: string;
  /**
   * The button that removes the choice.
   * @default "Clear selection"
   */
  clear?: string;
  /**
   * What the browser says when a required choice is missing.
   * @default "Choose an option."
   */
  required?: string;
}
export interface UploadLabels {
  /**
   * The status of a file that waits for its turn.
   * @default "Waiting"
   */
  queued?: string;
  /**
   * The status of a file on its way.
   * @default "Uploading"
   */
  uploading?: string;
  /**
   * The status of a file that has arrived.
   * @default "Complete"
   */
  complete?: string;
  /**
   * The status of a file that did not arrive, unless `describeError` gives a reason.
   * @default "Upload failed"
   */
  failed?: string;
  /**
   * The status of a file that the reader stopped.
   * @default "Cancelled"
   */
  cancelled?: string;
  /**
   * The native file picker.
   * @default "Add files"
   */
  add?: string;
  /**
   * The words after the file picker, for a mouse only. They are not in a small window, on a touch screen or in a
   * disabled queue.
   * @default "or drop them here"
   */
  drop?: string;
  /**
   * The status of a dropped file that does not match `accept`, and of a folder.
   * @default "File type not accepted"
   */
  wrongType?: string;
  /**
   * Sends a failed or stopped file again. `retryFile` receives this word.
   * @default "Retry"
   */
  retry?: string;
  /**
   * Stops a file that waits or transfers. `cancelFile` receives this word.
   * @default "Cancel"
   */
  cancel?: string;
  /**
   * Takes a file out of the queue. `removeFile` receives this word.
   * @default "Remove"
   */
  remove?: string;
  /**
   * The button beside the file picker that empties the queue and stops its transfers.
   * @default "Clear all"
   */
  reset?: string;
  /**
   * The name of the icon button that sends a file again, also shown when the pointer rests on it. It receives the word
   * from `retry` too. English reads "Retry march.csv".
   */
  retryFile?: (name: string, retry: string) => string;
  /** The name of the icon button that stops a file, as for `retryFile`. */
  cancelFile?: (name: string, cancel: string) => string;
  /** The name of the icon button that takes a file out, as for `retryFile`. */
  removeFile?: (name: string, remove: string) => string;
  /** The announced result of one file. English reads "march.csv: Complete". */
  fileStatus?: (name: string, text: string) => string;
  /** The announced result of several files. `failed` counts those that failed, were rejected or were cancelled. */
  filesChanged?: (count: number, failed: number) => string;
}
export interface SummaryLabels {
  /**
   * The heading of the list, unless the summary has a `title`.
   * @default "Check the following fields"
   */
  title?: string;
}
export interface SaveLabels {
  /**
   * The button that submits the form.
   * @default "Save changes"
   */
  save?: string;
  /**
   * The button that returns the form to its first values.
   * @default "Reset"
   */
  reset?: string;
}

type Key = "asyncChoice" | "dateField" | "dateRange" | "errorSummary" | "saveBar" | "uploadQueue";
// The same order for every action, so that renaming only its visible text also renames it for assistive technology.
const action = (name: string, text: string) => text + " " + name;
const english: { [K in Key]: (digits: (value: number) => string) => CompleteLabels[K] } = {
  dateField: () => ({
    calendar: "Calendar",
    previousMonth: "Previous month",
    nextMonth: "Next month",
    empty: "No date set",
    noSuchDay: "This date does not exist.",
    tooEarly: (date) => `Choose ${date} or later.`,
    tooLate: (date) => `Choose ${date} or earlier.`,
  }),
  dateRange: () => ({
    start: "From",
    end: "Through",
    empty: "No date set",
    chooseStart: "Choose the first day.",
    chooseEnd: "Choose the last day.",
  }),
  errorSummary: () => ({ title: "Check the following fields" }),
  saveBar: () => ({ save: "Save changes", reset: "Reset" }),
  asyncChoice: (digits) => ({
    search: "Search",
    count: (shown, total) => {
      if (shown < total) return `Showing ${digits(shown)} of ${digits(total)}. Keep typing to narrow the list.`;
      return total === 1 ? "1 choice" : digits(total) + " choices";
    },
    selected: (name) => "Selected " + name,
    unavailable: "Selection name unavailable",
    noMatches: "No matches",
    loading: "Loading…",
    failure: "Could not load choices.",
    retry: "Retry",
    more: "Show more",
    clear: "Clear selection",
    required: "Choose an option.",
  }),
  uploadQueue: (digits) => ({
    queued: "Waiting",
    uploading: "Uploading",
    complete: "Complete",
    failed: "Upload failed",
    cancelled: "Cancelled",
    add: "Add files",
    drop: "or drop them here",
    wrongType: "File type not accepted",
    retry: "Retry",
    cancel: "Cancel",
    remove: "Remove",
    reset: "Clear all",
    retryFile: action,
    cancelFile: action,
    removeFile: action,
    fileStatus: (name, text) => name + ": " + text,
    filesChanged: (count, failed) => {
      const files = digits(count) + " files";
      if (!failed) return files + " complete";
      if (failed === count) return files + " not uploaded";
      return `${files}: ${digits(count - failed)} complete, ${digits(failed)} not uploaded`;
    },
  }),
};
/** English with the digits of the provider's locale, then the provider's labels, then the component's own. */
export function useFormLabels<K extends Key>(key: K, own?: Labels[K]): CompleteLabels[K] {
  const locale = useLocale();
  const defaults = useMemo(() => english[key]((value) => value.toLocaleString(locale)), [key, locale]);
  return useLabels(key, defaults, own);
}
