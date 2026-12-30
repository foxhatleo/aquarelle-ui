import { type Accent, type ColorRole, palettes, semanticColors } from "@aquarelle-ui/tokens";
import { DEFAULT_THEME, type MantineColorsTuple } from "@mantine/core";

import { tones } from "./tones.js";

// The color names of the public props. Their types come from these lists.
export const words = [
  "text",
  "text-muted",
  "text-disabled",
  "text-inverse",
  "accent",
  "on-accent",
  "on-accent-subtle",
  ...tones,
] as const satisfies readonly ColorRole[];
export const grounds = [
  "bg",
  "surface",
  "surface-raised",
  "surface-hover",
  "accent-fill",
  "accent-subtle",
  "success-bg",
  "warning-bg",
  "danger-bg",
  "info-bg",
  "neutral-bg",
] as const satisfies readonly ColorRole[];
export const lines = [
  "border",
  "border-control",
  "accent",
  "success-border",
  "warning-border",
  "danger-border",
  "info-border",
  "neutral-border",
] as const satisfies readonly ColorRole[];

const roles = new Set<ColorRole>([...words, ...grounds, ...lines]);
const own = (role: ColorRole) => `var(--aq-${role})`;

export const isAccent = (name: unknown): name is Accent => typeof name === "string" && Object.hasOwn(palettes, name);
/** A role of an accent other than that of the provider. Every accent has a pale fill in dark and a deep one in light. */
export function accentRole(accent: Accent, role: ColorRole) {
  return `light-dark(${semanticColors(accent, "light")[role]},${semanticColors(accent, "dark")[role]})`;
}

/** Mantine resolves a color by its name in the theme. Everywhere else a name would reach the page as invalid CSS. */
export const namedColors: Record<string, MantineColorsTuple> = {
  ...Object.fromEntries(
    Array.from(roles, (role) => [role, Array(10).fill(own(role)) as unknown as MantineColorsTuple]),
  ),
  ...palettes,
};

const steps = Array.from({ length: 10 }, (_, step) => String(step));
const shades = "text filled filled-hover light light-hover light-color outline outline-hover".split(" ");
/**
 * What a component reads for a name, in place of the 26 variables that Mantine derives from each. The roles differ by
 * scheme already, so one value is enough. Mantine leaves out a variable without a value, as it does with its defaults.
 */
export function nameVariables() {
  const variables: Record<string, string | undefined> = {};
  const scheme: Record<string, string | undefined> = {};
  for (const name of Object.keys(namedColors)) {
    const known = isAccent(name) ? (role: ColorRole) => accentRole(name, role) : () => own(name as ColorRole);
    const values: Record<string, string> = {
      text: known("accent"),
      filled: known("accent-fill"),
      outline: known("accent"),
      // Mantine writes a menu item in this step.
      6: known("accent"),
    };
    // Mantine has an indigo of its own, whose variables are in its stylesheet for each scheme.
    const taken = name in DEFAULT_THEME.colors;
    for (const part of [...steps, ...shades]) {
      const variable = `--mantine-color-${name}-${part}`;
      if (!taken || values[part]) variables[variable] = values[part];
      if (shades.includes(part) && (!taken || values[part])) scheme[variable] = taken ? values[part] : undefined;
    }
  }
  return { variables, scheme } as Record<"variables" | "scheme", Record<string, string>>;
}
