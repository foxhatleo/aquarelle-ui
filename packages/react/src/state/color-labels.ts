import { useMemo } from "react";

import { useLabels, useLocale, type CompleteLabels } from "../provider/localization.js";

/**
 * The words of the color dialog. The names of its area and its sliders come from `saturation`, `hue` and `alpha`, which
 * the small picker below the field uses too.
 */
export interface ColorInputLabels {
  /**
   * The button below the small picker.
   * @default "Open color picker"
   */
  open?: string;
  /**
   * The heading of the dialog.
   * @default "Color picker"
   */
  title?: string;
  /**
   * What assistive technology reads for the place in the area. It receives whole numbers of percent. English reads
   * "Saturation 60%, brightness 40%", in the digits of the provider's `locale`.
   */
  position?: (saturation: number, brightness: number) => string;
  /**
   * The heading of the color the field had when the dialog opened.
   * @default "Before"
   */
  before?: string;
  /**
   * The heading of the color that the dialog would set.
   * @default "New"
   */
  after?: string;
  /**
   * Stands in for the color of an empty field.
   * @default "None"
   */
  none?: string;
  /**
   * Read once after the color has changed. It receives a hex code. English reads "New color #225588".
   * @default (color) => "New color " + color
   */
  changed?: (color: string) => string;
  /**
   * Names the group of red, green and blue.
   * @default "RGB"
   */
  rgb?: string;
  /**
   * The field for the red channel.
   * @default "Red"
   */
  red?: string;
  /**
   * The field for the green channel.
   * @default "Green"
   */
  green?: string;
  /**
   * The field for the blue channel.
   * @default "Blue"
   */
  blue?: string;
  /**
   * Names the group of hue, saturation and lightness.
   * @default "HSL"
   */
  hsl?: string;
  /**
   * The field for the saturation.
   * @default "Saturation"
   */
  saturation?: string;
  /**
   * The field for the lightness.
   * @default "Lightness"
   */
  lightness?: string;
  /**
   * The field for the hex code.
   * @default "Hex"
   */
  hex?: string;
  /**
   * Names the list of suggested colors.
   * @default "Swatches"
   */
  swatches?: string;
  /**
   * The button that closes the dialog and keeps the color of the field.
   * @default "Cancel"
   */
  cancel?: string;
  /**
   * The button that hands the new color to the field.
   * @default "Use color"
   */
  apply?: string;
}
function english(locale: string): CompleteLabels["colorInput"] {
  const { format } = new Intl.NumberFormat(locale, { style: "percent" });
  return {
    open: "Open color picker",
    title: "Color picker",
    position: (saturation, brightness) =>
      `Saturation ${format(saturation / 100)}, brightness ${format(brightness / 100)}`,
    before: "Before",
    after: "New",
    none: "None",
    changed: (color) => "New color " + color,
    rgb: "RGB",
    red: "Red",
    green: "Green",
    blue: "Blue",
    hsl: "HSL",
    saturation: "Saturation",
    lightness: "Lightness",
    hex: "Hex",
    swatches: "Swatches",
    cancel: "Cancel",
    apply: "Use color",
  };
}
export function useColorLabels() {
  const locale = useLocale();
  return useLabels(
    "colorInput",
    useMemo(() => english(locale), [locale]),
    undefined,
  );
}
