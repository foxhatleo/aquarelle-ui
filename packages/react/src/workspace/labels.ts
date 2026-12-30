import type { CompleteLabels } from "../provider/localization.js";

export interface AppShellLabels {
  /**
   * Names the navigation, and on a narrow page the button and the drawer that hold it.
   * @default "Navigation"
   */
  navigation?: string;
  /**
   * The link that jumps to the content.
   * @default "Skip navigation"
   */
  skip?: string;
}
export const shellEnglish: CompleteLabels["appShell"] = { navigation: "Navigation", skip: "Skip navigation" };
export interface CommandPaletteLabels {
  /**
   * The heading of the dialog and the text of its button, unless the palette has a `title`.
   * @default "Commands"
   */
  title?: string;
  /**
   * The label of the search field.
   * @default "Find a command"
   */
  search?: string;
  /**
   * Shown when the search has finished without results. Supply recovery instructions here if it failed.
   * @default "No matching commands"
   */
  noMatches?: string;
  /**
   * Shown and announced when the search takes more than a quarter of a second.
   * @default "Loading commands"
   */
  loading?: string;
}
export const paletteEnglish: CompleteLabels["commandPalette"] = {
  title: "Commands",
  search: "Find a command",
  noMatches: "No matching commands",
  loading: "Loading commands",
};
export interface SplitViewLabels {
  /**
   * What assistive technology reads for the size of the first pane. It receives a whole number of percent. English
   * reads "42%", in the digits of the provider's `locale`.
   */
  value?: (percent: number) => string;
}
export function splitEnglish(locale: string): CompleteLabels["splitView"] {
  const { format } = new Intl.NumberFormat(locale, { style: "percent" });
  return {
    value: (percent) => format(percent / 100),
  };
}
