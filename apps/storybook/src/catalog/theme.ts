import {
  accents,
  defaultAccent,
  fonts,
  palettes,
  radii,
  semanticColors,
  type Accent,
  type Scheme,
} from "@aquarelle-ui/tokens";
import { create } from "storybook/theming/create";

export const systemScheme = () => window.matchMedia("(prefers-color-scheme: dark)");
export function resolveScheme(appearance: unknown): Scheme {
  return appearance === "dark" || (appearance === "system" && systemScheme().matches) ? "dark" : "light";
}
export function theme(value: unknown, base: Scheme) {
  const accent = accents.find((a) => a === value) ?? defaultAccent;
  const colors = semanticColors(accent, base);
  return create({
    base,
    brandTitle: "Aquarelle",
    brandUrl: "./",
    brandTarget: "_self",
    brandImage: wordmark(accent, base),
    colorPrimary: colors.accent,
    // Storybook draws white text on the active sidebar row in both modes. In dark it deepens this color for the row and
    // also uses it for links and focus, so no role fits both.
    colorSecondary: base === "dark" ? palettes[accent][5] : colors.accent,
    appBg: colors.bg,
    appContentBg: colors.bg,
    appPreviewBg: colors.bg,
    appBorderColor: colors.border,
    appBorderRadius: parseFloat(radii.md) * 16,
    textColor: colors.text,
    textMutedColor: colors["text-muted"],
    textInverseColor: colors["on-accent"],
    barBg: colors["surface-raised"],
    barTextColor: colors["text-muted"],
    barSelectedColor: colors.accent,
    barHoverColor: colors["accent-strong"],
    inputBg: colors["surface-raised"],
    inputBorder: colors["border-control"],
    inputTextColor: colors.text,
    inputBorderRadius: parseFloat(radii.sm) * 16,
    fontBase: fonts.sans,
    fontCode: fonts.mono,
  });
}
function wordmark(accent: Accent, scheme: Scheme) {
  const colors = semanticColors(accent, scheme);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="166" height="36" viewBox="0 0 166 36">
 <path fill="${colors.accent}" d="M14 1C9 9 2 13 2 21a12 12 0 0 0 24 0C26 13 19 8 14 1Z"/>
 <path fill="${colors["accent-subtle-hover"]}" d="M14 8C10 16 3 18 3 24c5 11 19 11 22-1C20 23 16 18 14 8Z"/>
 <path fill="${colors["surface-raised"]}" d="m15 12 1.8 6.2L22 20l-5.2 1.8L15 28l-1.8-6.2L8 20l5.2-1.8Z"/>
 <text x="34" y="26" fill="${colors.text}" font-family="Georgia,serif" font-size="26" letter-spacing="-.8">Aquarelle</text></svg>`;
  return "data:image/svg+xml," + encodeURIComponent(svg);
}
