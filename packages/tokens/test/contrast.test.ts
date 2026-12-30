import { expect, test } from "vitest";

import { contrast, luminance } from "../src/contrast.js";
import { contrastIssues, accents, neutrals, palettes, semanticColors, type ColorRole } from "../src/index.js";

test("measures the full luminance range and rejects malformed colors", () => {
  expect(contrast("#ffffff", "#000000")).toBe(21);
  expect(contrast("#ffffff", "#ffffff")).toBe(1);
  expect(() => contrast("invalid", "#ffffff")).toThrow();
});

test("the neutral ramps step from light to dark", () => {
  for (const ramp of [neutrals.gray, neutrals.dark]) {
    const levels = ramp.map(luminance);
    expect(levels).toHaveLength(10);
    expect(levels).toEqual([...new Set(levels)].toSorted((a, b) => b - a));
  }
});

for (const accent of accents) {
  test(`${accent} steps consistently from light to dark`, () => {
    const ramp = palettes[accent].map(luminance);
    expect(ramp).toHaveLength(10);
    expect(ramp).toEqual([...new Set(ramp)].toSorted((a, b) => b - a));
  });
  for (const scheme of ["light", "dark"] as const) {
    test(`${accent} ${scheme} text, selection, status and interactive pairs`, () => {
      const colors = semanticColors(accent, scheme);
      expect(contrastIssues(colors)).toEqual([]);
      expect(semanticColors([...palettes[accent]], scheme)).toEqual(colors);
      function verify(fg: ColorRole, bg: ColorRole, threshold = 4.5) {
        const ratio = contrast(colors[fg], colors[bg]);
        expect.soft(ratio, `${fg} on ${bg}: ${ratio.toFixed(3)}`).toBeGreaterThanOrEqual(threshold);
      }
      for (const ground of ["bg", "surface", "surface-raised", "surface-hover", "code-bg"] as const) {
        for (const role of [
          "text",
          "text-muted",
          "text-placeholder",
          "danger",
          "success",
          "warning",
          "info",
          "neutral",
          "accent",
          "accent-strong",
        ] as const)
          verify(role, ground);
        for (const role of ["border-control", "focus"] as const) verify(role, ground, 3);
      }
      for (const kind of ["keyword", "string", "number", "function", "type", "comment"] as const) {
        verify(`code-${kind}`, "code-bg");
        verify(`code-${kind}`, "accent-subtle");
      }
      // A pressed control carries body text or a neutral label. It must also differ from its hover fill.
      verify("text", "surface-pressed");
      verify("neutral", "surface-pressed");
      verify("surface-pressed", "surface-hover", 1.15);
      for (const status of ["success", "danger", "warning", "info", "neutral"] as const) {
        verify(status, `${status}-bg`);
        verify("text", `${status}-bg`);
        for (const ground of ["bg", "surface", "surface-raised", "surface-hover", `${status}-bg`] as const)
          verify(`${status}-border`, ground, 3);
      }
      for (const fill of ["accent-fill", "accent-fill-hover", "accent-fill-pressed"] as const)
        verify("on-accent", fill);
      verify("on-accent-subtle", "accent-subtle");
      verify("on-accent-subtle", "accent-subtle-hover");
      verify("focus", "accent-subtle", 3);
      for (const role of ["text", "text-muted", "success", "warning", "danger", "info", "neutral"] as const)
        verify(role, "accent-subtle");
      for (const ground of ["bg", "surface", "surface-raised"] as const) verify("text-disabled", ground, 3);
      // The filled part of a slider. Its thumb also marks the value, so an app may still choose stronger lines.
      verify("accent-fill", "border", 3);
      verify("text-inverse", "text");
      verify("selection-text", "selection-bg", 5.5);
      // Selected text must stand out where it sits: on a page, in a field and in a chosen row.
      for (const ground of ["bg", "surface-raised"] as const) verify("selection-bg", ground, 1.5);
      verify("selection-bg", "accent-subtle", 1.35);
    });
  }
  test(`${accent} dark fills move toward the light when chosen, hovered and pressed`, () => {
    const colors = semanticColors(accent, "dark");
    for (const [before, after] of [
      ["accent-fill", "accent-fill-hover"],
      ["accent-fill-hover", "accent-fill-pressed"],
      ["surface-raised", "accent-subtle"],
      ["accent-subtle", "accent-subtle-hover"],
    ] as const) {
      expect.soft(luminance(colors[after]), after).toBeGreaterThan(luminance(colors[before]));
      expect.soft(contrast(colors[after], colors[before]), `${after} from ${before}`).toBeGreaterThanOrEqual(1.15);
    }
    expect(contrast(colors["accent-subtle"], colors["surface-raised"])).toBeGreaterThanOrEqual(1.2);
    expect(contrast(colors["on-accent-subtle"], colors["accent-subtle-hover"])).toBeGreaterThanOrEqual(5.5);
  });
}

test("a custom ramp can preserve the built-in semantic roles", () => {
  expect(semanticColors(palettes.rose, "light")).toEqual(semanticColors("rose", "light"));
});

test("code keeps its colors in every accent and apart from a change", () => {
  const kinds = ["code-keyword", "code-string", "code-number", "code-function", "code-type", "code-comment"] as const;
  for (const scheme of ["light", "dark"] as const) {
    const sets = accents.map((accent) => {
      const colors = semanticColors(accent, scheme);
      return kinds.map((kind) => colors[kind]);
    });
    expect(new Set(sets.map(String)).size).toBe(1);
    const { success, danger } = semanticColors("aqua", scheme);
    expect(new Set([...sets[0]!, success, danger]).size).toBe(8);
  }
});

test("overrides are checked against status borders and text on status fills", () => {
  const colors = semanticColors("aqua", "light");
  const failing = (overrides: Partial<Record<ColorRole, string>>) =>
    contrastIssues({ ...colors, ...overrides }).map((issue) => `${issue.foreground} on ${issue.background}`);
  expect(failing({ "info-border": "#a9c4ea" })).toContain("info-border on bg");
  expect(failing({ "code-string": "#5f9ea0" })).toEqual(["code-string on code-bg", "code-string on accent-subtle"]);
  expect(failing({ "danger-bg": "#c86458" })).toEqual(
    expect.arrayContaining(["text on danger-bg", "danger-border on danger-bg"]),
  );
});
