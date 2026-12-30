"use client";
import { createContext, use, useMemo } from "react";

import type { ChatLabels } from "../chat/labels.js";
import type { CodeLabels, LogViewerLabels } from "../code/labels.js";
import type { TableLabels } from "../data/labels.js";
import type { ReadingProgressLabels, TableOfContentsLabels } from "../editorial/labels.js";
import type { ConfirmDialogLabels, NotificationQueueLabels } from "../feedback/labels.js";
import type {
  ChoiceLabels,
  DateFieldLabels,
  DateLabels,
  SaveLabels,
  SummaryLabels,
  UploadLabels,
} from "../forms/labels.js";
import type { ColorInputLabels } from "../state/color-labels.js";
import type { FileInputLabels } from "../state/file-labels.js";
import type { AppShellLabels, CommandPaletteLabels, SplitViewLabels } from "../workspace/labels.js";

/** Labels of one component each. Types only, so the root entry loads none of them. */
interface ComponentLabels {
  /** Every DataTable. */
  dataTable?: TableLabels;
  /**
   * Every CodeBlock, including those in CodeTabs, DiffViewer and Chat. LogViewer uses them too, except the words that
   * `logViewer` has.
   */
  codeBlock?: CodeLabels;
  /** Every LogViewer. */
  logViewer?: LogViewerLabels;
  /** Every DateField. DateRange uses them too, except the words that `dateRange` has. */
  dateField?: DateFieldLabels;
  /** Every DateRange. */
  dateRange?: DateLabels;
  /** Every AsyncChoice. */
  asyncChoice?: ChoiceLabels;
  /** Every UploadQueue. */
  uploadQueue?: UploadLabels;
  /** Every ErrorSummary. */
  errorSummary?: SummaryLabels;
  /** Every SaveBar. */
  saveBar?: SaveLabels;
  /** Every ConfirmDialog. */
  confirmDialog?: ConfirmDialogLabels;
  /** Every NotificationQueue. */
  notificationQueue?: NotificationQueueLabels;
  /** Every TableOfContents. */
  tableOfContents?: TableOfContentsLabels;
  /** Every ReadingProgress. */
  readingProgress?: ReadingProgressLabels;
  /** Every AppShell. */
  appShell?: AppShellLabels;
  /** Every CommandPalette. */
  commandPalette?: CommandPaletteLabels;
  /** Every SplitView. */
  splitView?: SplitViewLabels;
  /** Every Chat, and every Transcript, ChatMessage and Composer outside one. Code in a reply uses `codeBlock`. */
  chat?: ChatLabels;
  /** The dialog of every ColorInput, and the button that opens it. */
  colorInput?: ColorInputLabels;
  /** Every FileInput. */
  fileInput?: FileInputLabels;
}
export interface Labels extends ComponentLabels {
  /**
   * Close buttons of dialogs, drawers and similar surfaces.
   * @default "Close"
   */
  close?: string;
  /**
   * The close button of an Alert.
   * @default "Dismiss"
   */
  dismiss?: string;
  /**
   * The button that shows or hides a password.
   * @default "Toggle password visibility"
   */
  togglePassword?: string;
  /**
   * The eye dropper of a ColorInput.
   * @default "Pick a color from the screen"
   */
  pickColor?: string;
  /**
   * The area in the pickers of a ColorInput.
   * @default "Saturation and brightness"
   */
  saturation?: string;
  /**
   * The slider for the hue in the pickers of a ColorInput, and the field beside it.
   * @default "Hue"
   */
  hue?: string;
  /**
   * The slider for the opacity in the pickers of a ColorInput, and the field beside it, for formats that have one.
   * @default "Opacity"
   */
  alpha?: string;
  /** The arrow buttons of Pagination, and the page count that replaces the numbers on a narrow screen. */
  pagination?: {
    /**
     * The button to the first page, which only `withEdges` shows.
     * @default "First page"
     */
    first?: string;
    /**
     * The button to the page before.
     * @default "Previous page"
     */
    previous?: string;
    /**
     * The button to the page after.
     * @default "Next page"
     */
    next?: string;
    /**
     * The button to the last page, which only `withEdges` shows.
     * @default "Last page"
     */
    last?: string;
    /** Such as "Page 6 of 12". */
    position?: (page: number, pages: number) => string;
  };
}
type Complete<T> = T extends (...input: never[]) => unknown
  ? T
  : T extends object
    ? { [K in keyof T]-?: Complete<T[K]> }
    : T;
/** Every label is required. Write `satisfies CompleteLabels` after a translation to find what it lacks. */
export type CompleteLabels = Complete<Labels>;

export const defaultLocale = "en";
export const Localization = createContext<{ labels?: Labels | undefined; locale: string }>({ locale: defaultLocale });
export function useLocale() {
  return use(Localization).locale;
}

const isGroup = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
function merge<T>(base: T, next: unknown): T {
  if (next === undefined) return base;
  if (!isGroup(base) || !isGroup(next)) return next as T;
  const merged: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(next)) merged[key] = merge(merged[key], value);
  return merged as T;
}
/** English, then the provider's labels, then the instance's own. A missing or undefined label keeps the one before. */
export function useLabels<K extends keyof ComponentLabels>(
  key: K,
  english: CompleteLabels[K],
  own: ComponentLabels[K] | undefined,
): CompleteLabels[K] {
  const provided = use(Localization).labels?.[key];
  return useMemo(() => merge(merge(english, provided), own), [english, provided, own]);
}
