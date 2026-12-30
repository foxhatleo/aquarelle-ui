import { rem, type VariantColorResolverResult } from "@mantine/core";

export const tones = ["success", "warning", "danger", "info", "neutral"] as const;
export type Tone = (typeof tones)[number];
export function isTone(value: unknown): value is Tone {
  return tones.some((tone) => tone === value);
}

const mix = (color: string, share: number, other: string) => `color-mix(in srgb, ${color} ${share}%, ${other})`;
export const toneEdge = (tone: Tone) => `${rem(1)} solid var(--aq-${tone}-border)`;

/** What a tone changes in Mantine's result for a plain CSS color. */
export function toneVariant(tone: Tone, variant: string): Partial<VariantColorResolverResult> {
  const color = `var(--aq-${tone})`,
    fill = `var(--aq-${tone}-bg)`;
  if (variant === "filled") return { hover: mix(color, 88, "var(--aq-text)"), color: fill };
  if (variant === "light") return { background: fill, hover: mix(fill, 92, color) };
  if (variant === "outline") return { hover: fill, border: toneEdge(tone) };
  // Neutral is no color of its own, so it answers the pointer like everything else without one.
  if (variant === "subtle") return { hover: tone === "neutral" ? "var(--aq-surface-hover)" : fill };
  // This variant stays white in dark, where the tone itself is pale.
  if (variant === "white") return { color: `light-dark(${color}, ${fill})` };
  return {};
}
