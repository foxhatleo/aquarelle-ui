import { isColorValid, parseColor, type ColorInputProps } from "@mantine/core";

/**
 * A color as the point a reader chose. Hue is in degrees and alpha from 0 to 1. The others are percentages of HSV, and
 * `muted` is the saturation of HSL. Gray, black and white have no hue or saturation of their own. The ones here then
 * stay as they were, so that the way back leads to the same color. Nothing is rounded before it is shown.
 */
export interface Color {
  hue: number;
  saturation: number;
  value: number;
  muted: number;
  alpha: number;
}
type Format = NonNullable<ColorInputProps["format"]>;
interface Hsl {
  h: number;
  s: number;
  l: number;
}
interface Rgb {
  r: number;
  g: number;
  b: number;
}

export const clamp = (n: number, max: number) => Math.min(max, Math.max(0, n));
export const hasAlpha = (format: Format) => format.endsWith("a");

const lightness = ({ saturation, value }: Pick<Color, "saturation" | "value">) => value * (1 - saturation / 200);
/** The part of the range around middle gray that a saturation of 100% fills at this lightness. */
const range = (l: number) => Math.min(l, 100 - l);

/** Move within the area, or along the slider for the hue or the opacity. */
export function withHsv(color: Color, change: Partial<Omit<Color, "muted">>): Color {
  const next = { ...color, ...change };
  const l = lightness(next);
  return range(l) > 0 ? { ...next, muted: ((next.value - l) / range(l)) * 100 } : next;
}
export function withHsl(color: Color, change: Partial<Hsl>): Color {
  const { h, s, l } = { h: color.hue, s: color.muted, l: lightness(color), ...change };
  const value = l + (s / 100) * range(l);
  const saturation = value > 0 ? 200 * (1 - l / value) : color.saturation;
  return { ...color, hue: h, muted: s, value, saturation };
}
/** The other two channels keep the whole numbers that are on screen. */
export function withRgb(color: Color, change: Partial<Rgb>): Color {
  const shown = rgbOf(color);
  const { r, g, b } = { ...shown, ...change };
  if (r === shown.r && g === shown.g && b === shown.b) return color;
  const max = Math.max(r, g, b);
  const delta = max - Math.min(r, g, b);
  const sector = max === r ? (g - b) / delta : max === g ? 2 + (b - r) / delta : 4 + (r - g) / delta;
  return withHsv(color, {
    value: (max / 255) * 100,
    ...(max && { saturation: (delta / max) * 100 }),
    ...(delta && { hue: (sector * 60 + 360) % 360 }),
  });
}

export function rgbOf({ hue, saturation, value }: Color): Rgb {
  const channel = (offset: number) => {
    const k = (offset + hue / 60) % 6;
    return Math.round((value / 100) * (1 - (saturation / 100) * clamp(Math.min(k, 4 - k), 1)) * 255);
  };
  return { r: channel(5), g: channel(3), b: channel(1) };
}
export function hslOf(color: Color): Hsl {
  return { h: Math.round(color.hue), s: Math.round(color.muted), l: Math.round(lightness(color)) };
}

/** Undefined for text that is not a color yet. */
export function read(text: string): Color | undefined {
  if (!isColorValid(text.trim())) return undefined;
  const { h, s, v, a } = parseColor(text);
  const hue = h < 0 || h > 360 ? ((h % 360) + 360) % 360 : h;
  const plain = { hue, saturation: clamp(s, 100), value: clamp(v, 100), muted: 0, alpha: clamp(a, 1) };
  return withHsv(plain, {});
}
const pair = (n: number) => n.toString(16).padStart(2, "0");
/** The same text as Mantine writes, from the numbers that the fields show. */
export function write(format: Format, color: Color): string {
  const { r, g, b } = rgbOf(color);
  const { h, s, l } = hslOf(withHsv({ ...color, muted: 0 }, {}));
  const alpha = Math.round(color.alpha * 100) / 100;
  switch (format) {
    case "rgb":
      return `rgb(${r}, ${g}, ${b})`;
    case "rgba":
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    case "hsl":
      return `hsl(${h}, ${s}%, ${l}%)`;
    case "hsla":
      return `hsla(${h}, ${s}%, ${l}%, ${alpha})`;
    default:
      return "#" + pair(r) + pair(g) + pair(b) + (format === "hexa" ? pair(Math.round(color.alpha * 255)) : "");
  }
}

/** The value of a digit in any script. Each script has its ten digits in a row. */
function digit(sign: string) {
  let n = 0;
  while (n < 9 && /\p{Nd}/u.test(String.fromCodePoint(sign.codePointAt(0)! - n - 1))) n++;
  return String(n);
}
/** Read a number in the digits of any language, with or without its unit. Undefined for one that is not finished. */
export function readNumber(text: string): number | undefined {
  const plain = text
    .replaceAll(/\p{Nd}/gu, digit)
    .replaceAll(/[\s%٪°\u200e\u200f\u061c]/g, "")
    .replace(/[,٫]/, ".");
  return /^-?\d+(\.\d*)?$/.test(plain) ? Number(plain) : undefined;
}
