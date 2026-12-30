import type { CompleteLabels } from "../provider/localization.js";

export interface CodeLabels {
  /**
   * The button that turns the wrapping of long lines on and off.
   * @default "Wrap lines"
   */
  wrap?: string;
  /**
   * The copy button. On a single block this is also its accessible name, in place of `copySample`.
   * @default "Copy code"
   */
  copy?: string;
  /**
   * The accessible name of the copy button, which also says what it copies. It receives the visible text too, and has to
   * contain it. English reads "Copy code depth.ts".
   */
  copySample?: (sample: string, copy: string) => string;
  /**
   * Shown on the copy button and announced once the code is copied.
   * @default "Copied"
   */
  copied?: string;
  /**
   * Shown and announced when the browser does not let the page copy.
   * @default "Select the code and copy it manually."
   */
  failed?: string;
  /**
   * Shown above code with invisible characters that can change the order in which it reads.
   * @default "Contains direction controls. Check the original before using this code."
   */
  directionWarning?: string;
  /**
   * The name of the sample. Without one on the block, its filename or language comes first.
   * @default "Code sample"
   */
  region?: string;
}
export const codeEnglish: CompleteLabels["codeBlock"] = {
  wrap: "Wrap lines",
  copy: "Copy code",
  copySample: (sample, copy) => copy + " " + sample,
  copied: "Copied",
  failed: "Select the code and copy it manually.",
  directionWarning: "Contains direction controls. Check the original before using this code.",
  region: "Code sample",
};
/** The words that only a log has. It takes the others from `codeBlock`. */
export interface LogViewerLabels {
  /**
   * The copy button of a log that shows every line.
   * @default "Copy log"
   */
  copy?: string;
  /**
   * The copy button when older lines are left out.
   * @default "Copy visible lines"
   */
  copyVisible?: string;
  /**
   * The name of the log, unless it has a filename.
   * @default "Log"
   */
  region?: string;
  /** How many lines are shown, as plain numbers, when older ones are left out. English reads "Last 200 of 1,500". */
  range?: (visible: number, total: number) => string;
}
/** English writes the counts as the provider's locale does. */
export const logEnglish = (locale: string): CompleteLabels["logViewer"] => ({
  copy: "Copy log",
  copyVisible: "Copy visible lines",
  region: "Log",
  range: (visible, total) => `Last ${visible.toLocaleString(locale)} of ${total.toLocaleString(locale)}`,
});
