import { accents, contrast, palettes } from "@aquarelle-ui/tokens";
import { DEFAULT_THEME, defaultVariantColorsResolver, mergeMantineTheme } from "@mantine/core";
import { expect, test } from "vitest";

import { createDesign, resolveVariant } from "../src/theme/create-theme.js";

const theme: typeof DEFAULT_THEME = {
  ...DEFAULT_THEME,
  primaryColor: "aqua",
  primaryShade: { light: 6, dark: 4 },
  autoContrast: true,
};

const design = mergeMantineTheme(DEFAULT_THEME, createDesign({}).theme);

test("gray and dark come from the paper and ink colors, not from Mantine", () => {
  for (const name of ["gray", "dark"] as const) {
    expect(design.colors[name]).toHaveLength(10);
    for (const shade of design.colors[name]) expect(DEFAULT_THEME.colors[name]).not.toContain(shade);
  }
});

test("a filled accent keeps a readable label on hover in both schemes", () => {
  for (const color of accents) {
    const ramp = palettes[color];
    const result = resolveVariant({ theme: design, color, variant: "filled" });
    const inks = result.color.match(/#[0-9a-f]{6}/gi);
    const hovers = result.hover.match(/#[0-9a-f]{6}/gi);
    expect(inks, color).toHaveLength(2);
    expect(hovers, color).toHaveLength(2);
    for (const [index, resting] of [ramp[6], ramp[4]].entries()) {
      const ink = inks?.[index];
      const hover = hovers?.[index];
      if (!ink || !hover) throw Error("Missing color for " + color);
      expect(contrast(ink, resting), color).toBeGreaterThanOrEqual(4.5);
      expect(contrast(ink, hover), color).toBeGreaterThanOrEqual(4.5);
    }
  }
});

test("a subtle accent action hovers with the resting fill of a light one", () => {
  const hover = (options: object) =>
    resolveVariant({ theme: design, color: "aq", variant: "subtle", ...options }).hover;
  expect(hover({})).toBe("var(--aq-accent-subtle)");
  expect(hover({ variant: "light" })).toBe("var(--aq-accent-subtle-hover)");
  expect(hover({ color: "rose" })).toBe(resolveVariant({ theme: design, color: "rose", variant: "light" }).background);
});

test("the colors of a Mantine component that we do not export keep its look", () => {
  for (const opts of [{ color: "blue.4" }, { autoContrast: false }, { variant: "outline" }]) {
    const input = { theme, color: "blue", variant: "filled", ...opts };
    expect(resolveVariant(input)).toEqual(defaultVariantColorsResolver(input));
  }
});
