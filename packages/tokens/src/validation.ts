import { contrast } from "./contrast.js";
import type { ColorRole } from "./index.js";

export interface ContrastIssue {
  /** The role of the text or the line. */
  foreground: ColorRole;
  /** The role of the surface behind it. */
  background: ColorRole;
  /** The contrast of the pair, from 1 to 21. */
  ratio: number;
  /** The contrast that it needs. */
  minimum: number;
}

// The contract covers combinations used by the theme. Application-specific surfaces need their own checks.
export function contrastIssues(colors: Record<ColorRole, string>): ContrastIssue[] {
  const issues: ContrastIssue[] = [];
  function check(foreground: ColorRole, background: ColorRole, minimum = 4.5) {
    const ratio = contrast(colors[foreground], colors[background]);
    if (ratio < minimum) issues.push({ foreground, background, ratio, minimum });
  }
  for (const background of ["bg", "surface", "surface-raised", "surface-hover", "code-bg"] as const) {
    for (const foreground of [
      "text",
      "text-muted",
      "text-placeholder",
      "accent",
      "accent-strong",
      "success",
      "danger",
      "warning",
      "info",
      "neutral",
    ] as const)
      check(foreground, background);
    check("focus", background, 3);
    check("border-control", background, 3);
  }
  // A marked line keeps the colors of its code.
  for (const kind of ["keyword", "string", "number", "function", "type", "comment"] as const)
    for (const background of ["code-bg", "accent-subtle"] as const) check(`code-${kind}`, background);
  // Pressed fills carry body text or a neutral label, never a link, a status or an outline.
  check("text", "surface-pressed");
  check("neutral", "surface-pressed");
  for (const tone of ["success", "warning", "info", "danger", "neutral"] as const) {
    check(tone, `${tone}-bg`);
    check("text", `${tone}-bg`);
    for (const background of ["bg", "surface", "surface-raised", "surface-hover", `${tone}-bg`] as const)
      check(`${tone}-border`, background, 3);
  }
  for (const fill of ["accent-fill", "accent-fill-hover", "accent-fill-pressed"] as const) check("on-accent", fill);
  check("on-accent-subtle", "accent-subtle");
  check("on-accent-subtle", "accent-subtle-hover");
  check("text", "accent-subtle");
  check("accent", "accent-subtle");
  check("focus", "accent-subtle", 3);
  // A chosen row keeps the quiet words and marks of its cells.
  for (const foreground of ["text-muted", "success", "warning", "danger", "info", "neutral"] as const)
    check(foreground, "accent-subtle");
  // WCAG exempts disabled labels. They still have to be legible here.
  for (const background of ["bg", "surface", "surface-raised"] as const) check("text-disabled", background, 3);
  check("text-inverse", "text");
  check("selection-text", "selection-bg");
  // Selected text must also stand out from where it sits. A pale amber keeps the last limit low.
  check("selection-bg", "bg", 1.5);
  check("selection-bg", "surface-raised", 1.5);
  check("selection-bg", "accent-subtle", 1.35);
  return issues;
}
export function validate(colors: Record<ColorRole, string>) {
  const [issue] = contrastIssues(colors);
  if (issue)
    throw new TypeError(
      `Insufficient contrast for ${issue.foreground} on ${issue.background}. Expected ${issue.minimum}:1, got ${issue.ratio.toFixed(3)}:1.`,
    );
}
