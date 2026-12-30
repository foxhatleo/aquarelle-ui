import { durations, fontSizes, motion } from "@aquarelle-ui/tokens";
import type { ButtonProps, MantineTheme } from "@mantine/core";

import { accentRole, isAccent } from "./names.js";
import { isTone } from "./tones.js";

export type { Labels } from "../provider/localization.js";

/** The class of a list or panel that opens below a field. */
export const dropdown = "aq-options-panel";

/** What opens or changes in place takes the time of a Disclosure. */
export const opening = { transitionDuration: durations.standard };
export const movement = { ...opening, transitionTimingFunction: motion.ease };

/** A step of a scale from the name of a size, as Mantine scales its own. Any other size is left to Mantine. */
export function step(scale: "control" | "control-padding", size: string | number | undefined): string | undefined {
  if (!Object.hasOwn(fontSizes, size ?? "")) return undefined;
  return `calc(var(--aq-${scale}-${size}) * var(--mantine-scale))`;
}

export function primary(theme: MantineTheme, props: Pick<ButtonProps, "variant" | "color">) {
  return (!props.variant || props.variant === "filled") && (!props.color || props.color === theme.primaryColor);
}

/** What stands on a fill of a color. Mantine picks it for the light scheme alone, where the fills are deep. */
export function ink(color?: string) {
  if (isTone(color)) return `var(--aq-${color}-bg)`;
  return isAccent(color) ? accentRole(color, "on-accent") : "var(--aq-on-accent)";
}
