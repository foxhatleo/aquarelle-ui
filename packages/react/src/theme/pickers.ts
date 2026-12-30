import type {
  ColorInput,
  ColorPicker,
  MantineTheme,
  RangeSlider,
  Rating,
  SegmentedControl,
  Slider,
} from "@mantine/core";

import { dropdown, type Labels, movement } from "./shared.js";

const slider = {
  classNames: {
    root: "aq-slider",
    trackContainer: "aq-slider-rail",
    track: "aq-slider-track",
    bar: "aq-slider-bar",
    markWrapper: "aq-slider-stop",
    mark: "aq-slider-mark",
    markLabel: "aq-slider-mark-label",
    thumb: "aq-slider-thumb",
    label: "aq-slider-value aq-tabular",
  },
  // Mantine writes this size inline, so a stylesheet cannot change it.
  vars: (_: MantineTheme, { thumbSize }: { thumbSize?: string | number | undefined }) => ({
    root: {
      "--slider-track-disabled-bg": "var(--aq-text-disabled)",
      ...(thumbSize === undefined && { "--slider-thumb-size": "max(1.25rem, 2 * var(--slider-size))" }),
    },
  }),
};

/** Controls that set a value by pointing at it. */
export function pickers(labels: Labels) {
  return {
    ColorInput: {
      classNames: {
        input: "aq-identifier",
        dropdown,
        slider: "aq-color-slider",
        colorPreview: "aq-color-preview",
        preview: "aq-color-swatch",
        saturation: "aq-color-area",
        saturationOverlay: "aq-color-fill",
        sliderOverlay: "aq-color-fill",
        swatch: "aq-color-swatch",
      },
      defaultProps: { eyeDropperButtonProps: { "aria-label": labels.pickColor ?? "Pick a color from the screen" } },
    } satisfies Parameters<typeof ColorInput.extend>[0],
    // Mantine leaves these sliders without a name. ColorInput draws the same picker.
    ColorPicker: {
      defaultProps: {
        saturationLabel: labels.saturation ?? "Saturation and brightness",
        hueLabel: labels.hue ?? "Hue",
        alphaLabel: labels.alpha ?? "Opacity",
      },
    } satisfies Parameters<typeof ColorPicker.extend>[0],
    Rating: {
      defaultProps: { size: "lg", color: "var(--aq-warning)" },
      classNames: { root: "aq-rating", starSymbol: "aq-rating-star", label: "aq-rating-label" },
    } satisfies Parameters<typeof Rating.extend>[0],
    SegmentedControl: {
      defaultProps: movement,
      classNames: {
        root: "aq-segments",
        control: "aq-segment",
        label: "aq-segment-label",
        indicator: "aq-segment-mark",
      },
    } satisfies Parameters<typeof SegmentedControl.extend>[0],
    Slider: slider satisfies Parameters<typeof Slider.extend>[0],
    RangeSlider: { ...slider, defaultProps: { pushOnOverlap: false } } satisfies Parameters<
      typeof RangeSlider.extend
    >[0],
  };
}
