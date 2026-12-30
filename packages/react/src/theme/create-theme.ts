import {
  colorVariables,
  neutrals,
  defaultAccent,
  fontVariables,
  type Accent,
  resolvePalette,
  type Palette,
  type ColorOverrides,
  type ColorRole,
  spacing,
  fontSizes,
  leading,
  headingSizes,
  radii,
  radiusVariables,
  breakpoints,
  type Scheme,
} from "@aquarelle-ui/tokens";
import {
  createTheme,
  mergeThemeOverrides,
  type MantineThemeOverride,
  type CSSVariablesResolver,
  defaultVariantColorsResolver,
  rem,
  type VariantColorsResolver,
} from "@mantine/core";

import { components, type Labels } from "./components.js";
import { accentRole, isAccent, namedColors, nameVariables } from "./names.js";
import { isTone, toneVariant } from "./tones.js";

export interface DesignOptions {
  /**
   * The color of primary actions, links and focus. Pass a name, or ten opaque hex colors from pale to deep.
   * @default "aqua"
   */
  accent?: Accent | Palette;
  /** Other values for single roles, such as `text`, in one scheme. A pair that is hard to read throws an error. */
  colors?: Partial<Record<Scheme, ColorOverrides>>;
  /** Mantine theme options, such as the default props of a component. Keep the object outside your component. */
  extendTheme?: Omit<
    MantineThemeOverride,
    | "primaryColor"
    | "primaryShade"
    | "variantColorResolver"
    | "focusClassName"
    | "colors"
    | "white"
    | "black"
    | "fontFamily"
    | "fontFamilyMonospace"
    | "fontSizes"
    | "spacing"
    | "radius"
    | "defaultRadius"
    | "breakpoints"
    | "headings"
    | "shadows"
  >;
  /** Font stacks. Load the faces yourself. */
  fonts?: {
    /** Text and controls. */
    sans?: string;
    /** Titles and quotations. */
    serif?: string;
    /** Code, logs and other text to read character by character. */
    mono?: string;
  };
  /** Translations for every component below the provider. Props on a component win. */
  labels?: Labels;
  /**
   * The corners of controls. Panels are one step rounder.
   * @default "md"
   */
  radius?: "xs" | "sm" | "md" | "lg" | "xl";
}

// Mantine's component styles read these steps directly. Point each at the role it plays, so overrides reach them too.
const steps: Record<Scheme, Record<string, ColorRole>> = {
  light: {
    white: "surface-raised",
    black: "text",
    "gray-0": "surface",
    "gray-1": "surface-hover",
    "gray-2": "border",
    "gray-3": "border",
    "gray-4": "border-control",
    "gray-5": "text-disabled",
    "gray-6": "text-muted",
    "gray-7": "neutral",
    "gray-9": "text",
  },
  dark: {
    "dark-0": "text",
    "dark-1": "neutral",
    "dark-2": "text-muted",
    "dark-3": "text-disabled",
    "dark-4": "border",
    "dark-5": "surface-hover",
    "dark-6": "surface-raised",
    "dark-7": "bg",
  },
};

function variables(palette: Palette, accent: string, scheme: Scheme, overrides?: ColorOverrides) {
  return {
    ...colorVariables(palette, scheme, overrides),
    ...Object.fromEntries(
      Object.entries(steps[scheme]).map(([step, role]) => [`--mantine-color-${step}`, `var(--aq-${role})`]),
    ),
    "--mantine-color-gray-light": "var(--aq-neutral-bg)",
    "--mantine-color-gray-light-hover": "var(--aq-surface-pressed)",
    "--mantine-color-gray-light-color": "var(--aq-neutral)",
    "--mantine-color-bright": "var(--aq-text)",
    // The scale has three heights. Mantine's end steps share the nearest one.
    "--mantine-shadow-xs": "var(--aq-shadow-sm)",
    "--mantine-shadow-sm": "var(--aq-shadow-sm)",
    "--mantine-shadow-md": "var(--aq-shadow-md)",
    "--mantine-shadow-lg": "var(--aq-shadow-lg)",
    "--mantine-shadow-xl": "var(--aq-shadow-lg)",
    "--mantine-color-success": "var(--aq-success)",
    "--mantine-color-body": "var(--aq-bg)",
    "--mantine-color-text": "var(--aq-text)",
    "--mantine-color-dimmed": "var(--aq-text-muted)",
    "--mantine-color-placeholder": "var(--aq-text-placeholder)",
    "--mantine-color-default-color": "var(--aq-text)",
    "--mantine-color-default": "var(--aq-surface-raised)",
    "--mantine-color-default-hover": "var(--aq-surface-hover)",
    "--mantine-color-default-border": "var(--aq-border-control)",
    "--mantine-color-error": "var(--aq-danger)",
    "--mantine-color-anchor": "var(--aq-accent)",
    "--mantine-primary-color-contrast": "var(--aq-on-accent)",
    "--mantine-color-disabled-color": "var(--aq-text-disabled)",
    "--mantine-color-disabled": "var(--aq-surface)",
    "--mantine-color-disabled-border": "var(--aq-border)",
    [`--mantine-color-${accent}-filled`]: "var(--aq-accent-fill)",
    [`--mantine-color-${accent}-filled-hover`]: "var(--aq-accent-fill-hover)",
    [`--mantine-color-${accent}-outline`]: "var(--aq-accent)",
    [`--mantine-color-${accent}-outline-hover`]: "var(--aq-accent-subtle)",
    [`--mantine-color-${accent}-light-hover`]: "var(--aq-accent-subtle-hover)",
    [`--mantine-color-${accent}-light`]: "var(--aq-accent-subtle)",
    [`--mantine-color-${accent}-light-color`]: "var(--aq-on-accent-subtle)",
    [`--mantine-color-${accent}-text`]: "var(--aq-accent)",
  };
}

export const resolveVariant: VariantColorsResolver = (input) => {
  const { variant, theme } = input;
  // Mantine names gray itself, for an Avatar without a color and the buttons inside a field. An Avatar without a `name`
  // has no initials to choose an accent by.
  const color = input.color === "gray" || input.color === "initials" ? "neutral" : input.color;
  if (isTone(color)) {
    const plain = defaultVariantColorsResolver({ ...input, color: `var(--aq-${color})` });
    return { ...plain, ...toneVariant(color, variant) };
  }
  const result = defaultVariantColorsResolver(input);
  const accent = isAccent(color) && color;
  if (color && !accent && color !== theme.primaryColor) return result;
  const role = (name: ColorRole) => (accent ? accentRole(accent, name) : `var(--aq-${name})`);
  // White stays white in dark, where the accent itself is pale.
  if (variant === "white") return { ...result, color: theme.colors[accent || theme.primaryColor]![7] };
  if (variant === "filled")
    return {
      ...result,
      background: role("accent-fill"),
      hover: role("accent-fill-hover"),
      color: role("on-accent"),
    };
  if (variant === "light")
    return {
      ...result,
      background: role("accent-subtle"),
      hover: role("accent-subtle-hover"),
      color: role("on-accent-subtle"),
    };
  if (variant === "outline")
    return {
      ...result,
      hover: role("accent-subtle"),
      color: role("accent"),
      border: `${rem(1)} solid ${role("accent")}`,
    };
  // Mantine gives a subtle action the hover of a light one, so it would stand out more than a light action at rest.
  if (variant === "subtle") return { ...result, hover: role("accent-subtle"), color: role("on-accent-subtle") };
  if (variant === "transparent") return { ...result, color: role("on-accent-subtle") };
  return result;
};

export function createDesign({
  accent = defaultAccent,
  fonts,
  labels,
  radius = "md",
  colors,
  extendTheme,
}: DesignOptions): {
  theme: MantineThemeOverride;
  cssVariablesResolver: CSSVariablesResolver;
} {
  // A name of its own, because each accent keeps its ramp under its own name whatever the provider chooses.
  const name = "aq";
  const palette = resolvePalette(accent);
  const { white, black, gray, dark } = neutrals;
  // These follow provider options. The stylesheet holds the fixed sizes, so ordinary application CSS can change them.
  const names = nameVariables();
  const resolved = {
    variables: {
      ...names.variables,
      ...radiusVariables(radius),
      ...fontVariables(fonts),
      // Mantine paints a tooltip in fixed light steps in dark.
      "--tooltip-bg": "var(--aq-text)",
      "--tooltip-color": "var(--aq-text-inverse)",
      "--image-radius": "var(--aq-radius-control)",
      "--bi-radius": "var(--aq-radius-control)",
      // Mantine fills a hovered item with its dark line color. Keep the two apart when an app sets stronger lines.
      "--menu-item-hover": "var(--aq-surface-hover)",
    },
    light: { ...names.scheme, ...variables(palette, name, "light", colors?.light) },
    dark: { ...names.scheme, ...variables(palette, name, "dark", colors?.dark) },
  };
  const cssVariablesResolver: CSSVariablesResolver = () => resolved;
  const theme = createTheme({
    respectReducedMotion: true,
    primaryColor: name,
    spacing,
    radius: radii,
    breakpoints,
    colors: { ...namedColors, [name]: palette, gray, dark },
    white,
    black,
    primaryShade: { light: 6, dark: 4 },
    autoContrast: true,
    variantColorResolver: resolveVariant,
    defaultRadius: radius,
    fontFamily: "var(--aq-font-sans)",
    fontFamilyMonospace: "var(--aq-font-mono)",
    fontSizes,
    lineHeights: { xs: leading.body, sm: leading.body, md: leading.body, lg: leading.body, xl: leading.body },
    headings: { sizes: headingSizes, fontFamily: "var(--aq-font-serif)", fontWeight: "600" },
    focusRing: "auto",
    // A link in a list or a menu has no underline, so the cursor is part of how it shows that it can be used.
    cursorType: "pointer",
    focusClassName: "aq-focus",
    components: components(labels),
  });
  return { theme: extendTheme ? mergeThemeOverrides(theme, extendTheme) : theme, cssVariablesResolver };
}
