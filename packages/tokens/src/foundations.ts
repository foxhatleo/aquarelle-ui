export const spacing = {
  "2xs": "0.25rem",
  xs: "0.5rem",
  sm: "0.75rem",
  md: "1rem",
  lg: "1.5rem",
  xl: "2rem",
  "2xl": "3rem",
  "3xl": "4rem",
} as const;

export const radii = { xs: "0.25rem", sm: "0.375rem", md: "0.5rem", lg: "0.75rem", xl: "1rem" } as const;
/** Corner values for controls and for the panels around them, one step rounder. */
export function radiusVariables(size: keyof typeof radii = "md") {
  const steps = Object.values(radii);
  const control = radii[size];
  return {
    "--aq-radius-control": control,
    "--aq-radius-panel": steps[steps.indexOf(control) + 1] ?? control,
  };
}
export const breakpoints = { xs: "36em", sm: "48em", md: "62em", lg: "75em", xl: "88em" } as const;
export const controlHeights = { xs: "1.75rem", sm: "2.25rem", md: "2.75rem", lg: "3rem", xl: "3.5rem" } as const;
/** The space beside the label of a button, about a third of its height. */
export const controlPaddings = { xs: "0.5rem", sm: "0.75rem", md: "0.875rem", lg: "1rem", xl: "1.25rem" } as const;
/** The box of a checkbox or radio and the height of a switch. Each fits into a line of the text beside it. */
export const choiceSizes = { xs: "1rem", sm: "1.125rem", md: "1.25rem", lg: "1.375rem", xl: "1.5rem" } as const;
/** For small parts. On a touch screen the stylesheets raise `control-compact`, but never `control-fixed`. */
const compactHeights = { xs: "1.5rem", sm: "1.75rem" } as const;
export const durations = { fast: 120, standard: 180, overlay: 220 } as const;
/** Shared stacking levels. The step is the distance between consecutive dialogs. */
export const zIndex = { app: 100, modal: 200, popover: 300, overlay: 400, skip: 10000, step: 10 } as const;
export const motion = {
  fast: durations.fast + "ms",
  standard: durations.standard + "ms",
  overlay: durations.overlay + "ms",
  ease: "cubic-bezier(.22, 1, .36, 1)",
} as const;
export const shadows = {
  light: {
    sm: "0 1px 3px rgb(40 29 20 / 8%)",
    md: "0 8px 24px -5px rgb(40 29 20 / 14%)",
    lg: "0 16px 44px -8px rgb(40 29 20 / 18%)",
  },
  dark: {
    sm: "0 1px 3px rgb(0 0 0 / 28%)",
    md: "0 8px 24px -5px rgb(0 0 0 / 40%)",
    lg: "0 16px 44px -8px rgb(0 0 0 / 50%)",
  },
} as const;

export function scaleVariables(name: string, scale: Record<string, string>) {
  return Object.fromEntries(Object.entries(scale).map(([key, value]) => [`--aq-${name}-${key}`, value]));
}

export const fontSizes = { xs: "0.75rem", sm: "0.875rem", md: "1rem", lg: "1.125rem", xl: "1.25rem" } as const;
// Unitless values scale with the local font, including wrapped controls and translated copy.
export const leading = { compact: "1.4", body: "1.5", relaxed: "1.6" } as const;
export const reading = { size: "1.0625rem", leading: "1.72", "cjk-leading": "1.9", measure: "38rem" } as const;
// The serif has a low x-height, so a title needs more than its nominal size to stand above sans text. Its last serif step
// is 20px. The two steps below it use the sans face.
export const headingSizes = {
  h1: { fontSize: "clamp(2rem, 1.5rem + 2vw, 2.75rem)", lineHeight: "1.15", letterSpacing: "-0.025em" },
  h2: { fontSize: "clamp(1.625rem, 1.375rem + 1vw, 1.875rem)", lineHeight: "1.25", letterSpacing: "-0.015em" },
  h3: { fontSize: "1.5rem", lineHeight: "1.3", letterSpacing: "-0.005em" },
  h4: { fontSize: "1.25rem", lineHeight: "1.35", letterSpacing: "normal" },
  h5: { fontSize: "1rem", lineHeight: "1.4", letterSpacing: "normal" },
  h6: { fontSize: "0.875rem", lineHeight: "1.45", letterSpacing: "normal" },
} as const;

function foundation() {
  return {
    ...scaleVariables("type", fontSizes),
    ...scaleVariables("measure", { form: "32rem", column: "44rem", page: "58rem" }),
    ...scaleVariables("leading", leading),
    ...scaleVariables("reading", reading),
    ...Object.fromEntries(
      Object.entries(headingSizes).flatMap(([name, { fontSize, lineHeight, letterSpacing }]) => [
        [`--aq-${name}-size`, fontSize],
        [`--aq-${name}-leading`, lineHeight],
        [`--aq-${name}-tracking`, letterSpacing],
      ]),
    ),
    ...scaleVariables("space", spacing),
    ...scaleVariables("radius", radii),
    ...radiusVariables(),
    ...scaleVariables("control", controlHeights),
    ...scaleVariables("control-padding", controlPaddings),
    ...scaleVariables("control-compact", { xs: compactHeights.xs }),
    ...scaleVariables("control-fixed", compactHeights),
    ...scaleVariables("focus", { width: "2px", offset: "2px" }),
    ...scaleVariables("weight", { label: "550", strong: "600" }),
    ...scaleVariables("motion", motion),
    ...Object.fromEntries(Object.entries(zIndex).map(([key, value]) => [`--aq-z-${key}`, String(value)])),
  };
}
// The stylesheet of this package holds these. The mark lets a bundler leave them out of an application's script.
export const foundationVariables = /* @__PURE__ */ foundation();
