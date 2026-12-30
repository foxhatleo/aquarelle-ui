import { validate } from "./validation.js";
export { contrastIssues, type ContrastIssue } from "./validation.js";
import { luminance } from "./contrast.js";
export { contrast, luminance } from "./contrast.js";
import { scaleVariables, shadows } from "./foundations.js";
import { palettes, type Accent, type Palette } from "./palettes.js";
export { palettes, accents, defaultAccent, type Accent, type Palette } from "./palettes.js";
export {
  fontSizes,
  leading,
  reading,
  headingSizes,
  spacing,
  radii,
  shadows,
  motion,
  durations,
  zIndex,
  breakpoints,
  controlHeights,
  controlPaddings,
  choiceSizes,
  foundationVariables,
  radiusVariables,
} from "./foundations.js";
export type Scheme = "light" | "dark";
export const fonts: Readonly<Record<"sans" | "serif" | "mono", string>> = Object.freeze({
  sans: '"Geist Variable", "Geist", system-ui, -apple-system, "Segoe UI", sans-serif',
  serif: '"Newsreader Variable", "Newsreader", "Newsreader Fallback", Georgia, "Iowan Old Style", serif',
  mono: '"Geist Mono Variable", "Geist Mono", ui-monospace, Menlo, Consolas, monospace',
});

const surfaces = {
  light: {
    bg: "#f9f8f6",
    surface: "#f2f0ec",
    "surface-raised": "#fefdfc",
    "surface-hover": "#eae6e0",
    text: "#221f26",
    "text-muted": "#655f6a",
    "text-placeholder": "#655f6a",
    border: "#e3dfdc",
    "border-control": "#807986",
    danger: "#ac2720",
    "danger-bg": "#ffe5df",
    "danger-border": "#c86458",
    success: "#00674e",
    "success-bg": "#d2f4e8",
    "success-border": "#3d9075",
    warning: "#8e4300",
    "warning-bg": "#ffebce",
    "warning-border": "#be6f3b",
    info: "#184f93",
    "info-bg": "#dcecff",
    "info-border": "#4e84cd",
    neutral: "#514a56",
    "neutral-bg": "#eceae6",
    "neutral-border": "#87808d",
    "surface-pressed": "#d8d3ca",
    "code-bg": "#edeae5",
    "code-keyword": "#613888",
    "code-string": "#015c5c",
    "code-number": "#7b3c00",
    "code-function": "#1f4c94",
    "code-type": "#5a5000",
    "code-comment": "#655f6a",
    "text-disabled": "#78717c",
    "text-inverse": "#ffffff",
  },
  dark: {
    bg: "#12141c",
    surface: "#1a1d27",
    "surface-raised": "#222532",
    "surface-hover": "#2f3347",
    text: "#e4e3ec",
    "text-muted": "#acafbf",
    "text-placeholder": "#a5a7b7",
    border: "#34384a",
    "border-control": "#8389a0",
    danger: "#ff9586",
    "danger-bg": "#482725",
    "danger-border": "#c56154",
    success: "#78e1c0",
    "success-bg": "#133b36",
    "success-border": "#179073",
    warning: "#ffc080",
    "warning-bg": "#432e20",
    "warning-border": "#ac7231",
    info: "#98c8ff",
    "info-bg": "#183252",
    "info-border": "#5482b5",
    neutral: "#c9c9d6",
    "neutral-bg": "#34384a",
    "neutral-border": "#82828e",
    "surface-pressed": "#3d4359",
    "code-bg": "#191c25",
    "code-keyword": "#cdaef2",
    "code-string": "#7dcece",
    "code-number": "#f5ab77",
    "code-function": "#93c0fb",
    "code-type": "#d9cd82",
    "code-comment": "#acafbf",
    "text-disabled": "#9093a5",
    "text-inverse": "#12141c",
  },
};

const { light: day, dark: night } = surfaces;
/** Paper, ink and the ramps between them, lightest first. They replace Mantine's white, black, gray and dark. */
export const neutrals = Object.freeze({
  white: day["surface-raised"],
  black: day.text,
  gray: Object.freeze([
    day.surface,
    day["surface-hover"],
    day.border,
    "#cfc9cc",
    "#b0a9b1",
    day["border-control"],
    day["text-muted"],
    day.neutral,
    "#38323d",
    day.text,
  ] as const),
  dark: Object.freeze([
    night.text,
    night.neutral,
    night["text-muted"],
    night["text-disabled"],
    night.border,
    night["surface-hover"],
    night["surface-raised"],
    night.bg,
    "#0e1017",
    "#090a0f",
  ] as const),
});

export function resolvePalette(accent: Accent | Palette): Palette {
  const ramp = typeof accent === "string" ? palettes[accent] : accent;
  if (!Array.isArray(ramp) || ramp.length !== 10 || !Array.from(ramp).every(isHex)) {
    throw new TypeError("An accent must be a supported name or ten #rrggbb colors, lightest first.");
  }
  if (typeof accent !== "string" && !Object.values(palettes).some((value) => value === accent)) {
    const levels = ramp.map(luminance);
    if (levels.some((level, i) => i > 0 && level >= (levels[i - 1] ?? 0)))
      throw new TypeError("Accent colors must decrease in luminance.");
    return Object.freeze([...accent] as const);
  }
  return ramp;
}
function isHex(value: unknown) {
  return typeof value === "string" && /^#[a-f0-9]{6}$/i.test(value);
}

export function semanticColors(accent: Accent | Palette, scheme: Scheme) {
  if (scheme !== "light" && scheme !== "dark") throw new TypeError("Unknown color scheme.");
  return roles(resolvePalette(accent), scheme);
}

function roles(ramp: Palette, scheme: Scheme) {
  const dark = scheme === "dark";
  // Raised and hovered surfaces get lighter in dark, so chosen, hovered and pressed fills do too.
  return {
    ...surfaces[scheme],
    accent: dark ? ramp[3] : ramp[7],
    "accent-strong": dark ? ramp[2] : ramp[8],
    "accent-subtle-hover": dark ? ramp[7] : ramp[2],
    "accent-subtle": dark ? ramp[8] : ramp[1],
    "on-accent-subtle": dark ? ramp[1] : ramp[8],
    "accent-fill": dark ? ramp[4] : ramp[6],
    "accent-fill-hover": dark ? ramp[3] : ramp[7],
    "on-accent": dark ? "#000000" : "#ffffff",
    "accent-fill-pressed": dark ? ramp[2] : ramp[8],
    "selection-bg": dark ? ramp[6] : ramp[3],
    "selection-text": dark ? "#ffffff" : ramp[9],
    focus: dark ? ramp[3] : ramp[7],
  };
}

export type ColorRole = keyof ReturnType<typeof semanticColors>;

function prefixed(values: Record<string, string>) {
  return Object.fromEntries(Object.entries(values).map(([role, value]) => [`--aq-${role}`, value]));
}

export type ColorOverrides = Partial<Record<ColorRole, string>>;
export function colorVariables(accent: Accent | Palette, scheme: Scheme, overrides: ColorOverrides = {}) {
  const colors = semanticColors(accent, scheme);
  for (const [name, value] of Object.entries(overrides)) {
    if (value === undefined) continue;
    if (!Object.hasOwn(colors, name) || !isHex(value))
      throw new TypeError("Only semantic roles with #rrggbb values can be overridden.");
  }
  const defined = Object.fromEntries(Object.entries(overrides).filter(([, v]) => v !== undefined));
  const result = { ...colors, ...defined };
  // Validate the rendered combination so overrides can repair the original ramp.
  if (typeof accent !== "string" || Object.keys(defined).length) validate(result);
  return { ...prefixed(result), ...scaleVariables("shadow", shadows[scheme]) };
}

export function fontVariables(overrides?: Partial<typeof fonts>) {
  const { sans = fonts.sans, mono = fonts.mono, serif = fonts.serif } = overrides ?? {};
  // Accept family names and simple custom properties, never arbitrary CSS fragments.
  const family = /(?:"[^"\\]+"|'[^'\\]+'|[\p{L}\p{N}_-]+(?: +[\p{L}\p{N}_-]+)*)/u.source;
  const item = "(?:" + family + "|var\\(--[\\w-]+(?:\\s*,\\s*" + family + ")?\\))";
  const stack = new RegExp("^\\s*" + item + "(?:\\s*,\\s*" + item + ")*\\s*$", "u");
  if (
    [sans, mono, serif].some((value) => typeof value !== "string" || /[;{}<>/\\\r\n]/.test(value) || !stack.test(value))
  )
    throw new TypeError("Expected a font-family list.");
  return prefixed({ "font-sans": sans, "font-serif": serif, "font-mono": mono });
}
