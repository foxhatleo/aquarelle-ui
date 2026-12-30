import type { CompleteLabels } from "../provider/localization.js";

export interface TableOfContentsLabels {
  /**
   * The heading and name of the list, unless it has a `label`.
   * @default "On this page"
   */
  label?: string;
}
export const contentsEnglish: CompleteLabels["tableOfContents"] = { label: "On this page" };
export interface ReadingProgressLabels {
  /**
   * The name of the bar, unless it has a `label`.
   * @default "Reading progress"
   */
  label?: string;
}
export const progressEnglish: CompleteLabels["readingProgress"] = { label: "Reading progress" };
