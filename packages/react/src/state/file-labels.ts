import { useLabels, type CompleteLabels } from "../provider/localization.js";

/** What a FileInput says about files that were dropped on it. The picker of the browser speaks for itself. */
export interface FileInputLabels {
  /**
   * The message for dropped files that do not match `accept`, and for folders. It receives their names. English reads
   * "File type not accepted: report.pdf".
   */
  wrongType?: (names: string) => string;
  /**
   * The message when several files are dropped on a field for one.
   * @default "This field takes one file."
   */
  oneFile?: string;
}
const english: CompleteLabels["fileInput"] = {
  wrongType: (names) => "File type not accepted: " + names,
  oneFile: "This field takes one file.",
};
export const useFileLabels = () => useLabels("fileInput", english, undefined);
