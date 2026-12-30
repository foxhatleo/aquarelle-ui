import { defaultCssVariablesResolver, useMantineTheme, type CSSVariablesResolver } from "@mantine/core";
import { useMemo } from "react";

const root = ':root[data-mantine-color-scheme="dark"]';
/**
 * Mantine's dark rules still match on paper and give these parts its white or its darkest step, so set them by role. The
 * selectors have no weight of their own and give way to the application's.
 */
const parts = [
  ['.aq-alert-message:not([data-variant="filled"])', "color:var(--aq-text)"],
  ['.aq-badge[data-variant="dot"]', "color:var(--aq-text)"],
  [".aq-segments", "background-color:var(--aq-surface-hover)"],
]
  .map(([part, color]) => `:where(${root} ${part}){${color}}`)
  .join("");

/**
 * The light colors for paper while the document is still marked dark: before hydration, without scripts, or in a
 * browser that does not announce printing. DocumentOwner changes the mark itself. Follow Mantine's own variables, which
 * have the same weight.
 */
export function PrintColors({ resolver, nonce }: { resolver: CSSVariablesResolver; nonce: string | undefined }) {
  const theme = useMantineTheme();
  const css = useMemo(() => {
    // The design replaces only some of Mantine's colors. A light red badge, for example, keeps Mantine's fill.
    const [base, design] = [defaultCssVariablesResolver(theme), resolver(theme)];
    const night = new Map(Object.entries({ ...base.dark, ...design.dark }));
    // In dark the design points the dark steps at its surfaces and text, so take the dark hue from the ramp itself.
    const ramp: readonly string[] = theme.colors.dark;
    const values = Object.entries({ "--mantine-color-scheme": "light", ...base.light, ...design.light })
      .filter(([name, value]) => value !== night.get(name))
      .map(([name, value]) => `${name}:${value.replace(/var\(--mantine-color-dark-(\d)\)/, (_, n) => ramp[n]!)};`);
    // A color that fades from dark to light would be printed at its start.
    return `${root}{${values.join("")}}${parts}*,*::before,*::after{transition:none!important}`;
  }, [resolver, theme]);
  return (
    <style data-mantine-styles="print" media="print" nonce={nonce}>
      {css}
    </style>
  );
}
