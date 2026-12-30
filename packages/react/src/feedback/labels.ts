import type { CompleteLabels } from "../provider/localization.js";

export interface ConfirmDialogLabels {
  /**
   * The button that closes the dialog without the action. It is off while the action runs, until `hide` replaces it.
   * @default "Cancel"
   */
  cancel?: string;
  /**
   * The status while the action runs.
   * @default "Working…"
   */
  pending?: string;
  /**
   * The status of a finished action while its owner keeps the dialog open.
   * @default "Complete"
   */
  complete?: string;
  /**
   * The status after five seconds.
   * @default "Still working. You can hide this dialog."
   */
  slow?: string;
  /**
   * Replaces Cancel after five seconds.
   * @default "Hide dialog"
   */
  hide?: string;
  /**
   * Opens a hidden dialog again when there is no trigger.
   * @default "Show details"
   */
  resume?: string;
  /**
   * Shown when the action fails, unless the dialog has an `errorMessage`.
   * @default "This didn't finish. Try again or cancel."
   */
  error?: string;
}
export const confirmEnglish: CompleteLabels["confirmDialog"] = {
  cancel: "Cancel",
  pending: "Working…",
  complete: "Complete",
  slow: "Still working. You can hide this dialog.",
  hide: "Hide dialog",
  resume: "Show details",
  error: "This didn't finish. Try again or cancel.",
};
export interface NotificationQueueLabels {
  /**
   * The name of the list, unless the queue has a `label`.
   * @default "Notifications"
   */
  label?: string;
  /**
   * The button that removes a notice. English reads "Dismiss Note saved". A message that is not plain text cannot
   * become part of a name and arrives as undefined.
   */
  dismiss?: (message: string | undefined) => string;
  /**
   * Shown and announced after the last dismissal, while focus stays in the list.
   * @default "No notifications"
   */
  empty?: string;
  /**
   * What a tone means, read before the message. A neutral notice has no such word.
   * @default { success: "Success", warning: "Warning", danger: "Error", info: "Information" }
   */
  tones?: {
    /** Read before a notice with the success tone. */
    success?: string;
    /** Read before a notice with the warning tone. */
    warning?: string;
    /** Read before a notice with the danger tone. */
    danger?: string;
    /** Read before a notice with the info tone. */
    info?: string;
  };
}
export const queueEnglish: CompleteLabels["notificationQueue"] = {
  label: "Notifications",
  dismiss: (message) => (message === undefined ? "Dismiss" : "Dismiss " + message),
  empty: "No notifications",
  tones: { success: "Success", warning: "Warning", danger: "Error", info: "Information" },
};
export type Tones = CompleteLabels["notificationQueue"]["tones"];
