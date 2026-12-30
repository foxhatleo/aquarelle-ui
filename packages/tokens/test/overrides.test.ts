import { expect, test } from "vitest";

import {
  contrastIssues,
  semanticColors,
  colorVariables,
  fontVariables,
  type Palette,
  palettes,
  resolvePalette,
} from "../src/index.js";

test("semantic overrides affect only the requested role", () => {
  expect(() => colorVariables("aqua", "light", { text: "#ffffff" })).toThrow(/contrast for text/);
  const base = colorVariables("rose", "dark");
  expect(colorVariables("rose", "dark", { accent: "#abcdfe" })).toEqual({ ...base, "--aq-accent": "#abcdfe" });
});
test("rejects invalid colors, missing steps and unsafe CSS fragments", () => {
  const bad: [...Palette] = [...palettes.aqua];
  expect(resolvePalette(bad)).toEqual(palettes.aqua);
  bad.reverse();
  expect(() => resolvePalette(bad)).toThrow(/luminance/);
  bad.reverse();
  bad[0] = "#zzz";
  expect(() => resolvePalette(bad)).toThrow(/colors/);
  bad.pop();
  expect(() => resolvePalette(bad)).toThrow(/colors/);
  expect(() =>
    colorVariables(
      ["#ffffff", "#eeeeee", "#dddddd", "#cccccc", "#bbbbbb", "#aaaaaa", "#999999", "#888888", "#777777", "#666666"],
      "light",
    ),
  ).toThrow(/contrast/);
  for (const sans of ["Foo /*", "'Foo", "Bar,", "var(--oops"]) expect(() => fontVariables({ sans })).toThrow();
  expect(fontVariables({ sans: "var(--brand), sans-serif" })["--aq-font-sans"]).toBe("var(--brand), sans-serif");
  expect(() => colorVariables("aqua", "light", { text: "inherit" })).toThrow();
  expect(() => fontVariables({ sans: "A; color: red" })).toThrow();
});

test("a semantic override can repair an otherwise failing accent", () => {
  const ramp: [...Palette] = [...palettes.aqua];
  ramp[6] = "#7a7a7a";
  const issues = contrastIssues(semanticColors(ramp, "light"));
  expect(issues.map((i) => i.background)).toContain("accent-fill");
  expect(() => colorVariables(ramp, "light")).toThrow(/contrast/);
  expect(colorVariables(ramp, "light", { "accent-fill": "#0063c9" })["--aq-accent-fill"]).toBe("#0063c9");
  // Dark uses the same step behind selected text.
  expect(contrastIssues(semanticColors(ramp, "dark")).map((issue) => issue.background)).toEqual(["selection-bg"]);
  expect(() => colorVariables(ramp, "dark", { "selection-bg": "#0063c9" })).not.toThrow();
});

test("a selection that disappears into its page or field is rejected", () => {
  for (const [scheme, hidden] of [
    ["light", "#fefdfc"],
    ["dark", "#222532"],
  ] as const) {
    const text = scheme === "light" ? "#000000" : "#ffffff";
    expect(() => colorVariables("aqua", scheme, { "selection-bg": hidden, "selection-text": text })).toThrow(
      /contrast for selection-bg/,
    );
  }
});

test("a selection is checked against the page, a field and a chosen row", () => {
  for (const scheme of ["light", "dark"] as const) {
    const colors = semanticColors("aqua", scheme);
    for (const ground of ["bg", "surface-raised", "accent-subtle"] as const) {
      const hidden = contrastIssues({ ...colors, "selection-bg": colors[ground] });
      expect(hidden).toContainEqual(expect.objectContaining({ foreground: "selection-bg", background: ground }));
    }
  }
});

test("a disabled label or a chosen row that cannot be read is rejected", () => {
  // The page and card colors themselves.
  expect(() => colorVariables("aqua", "light", { "text-disabled": "#f9f8f6" })).toThrow(/contrast for text-disabled/);
  expect(() => colorVariables("aqua", "dark", { "text-disabled": "#222532" })).toThrow(/contrast for text-disabled/);
  // Dark enough for every neutral surface, but not for a row with the chosen fill.
  expect(() => colorVariables("aqua", "light", { "text-muted": "#6a646f" })).toThrow(
    /contrast for text-muted on accent-subtle/,
  );
});
test("font stacks support commas in names and a custom property fallback", () => {
  const sans = 'var(--brand, sans-serif), "Jones, Inc.", system-ui';
  expect(fontVariables({ sans })["--aq-font-sans"]).toBe(sans);
  for (const value of ["var(--brand, url(x))", "var(--brand,)", "var(--brand);color:red", "   "])
    expect(() => fontVariables({ sans: value })).toThrow();
});
