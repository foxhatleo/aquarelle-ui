import { expect, test } from "vitest";

import { foundationVariables, radii, radiusVariables } from "../src/index.js";

test("a radius choice sets the control corner and a rounder panel corner", () => {
  expect(radiusVariables("xs")).toEqual({ "--aq-radius-control": radii.xs, "--aq-radius-panel": radii.sm });
  expect(radiusVariables("md")).toEqual({ "--aq-radius-control": radii.md, "--aq-radius-panel": radii.lg });
  expect(radiusVariables("xl")).toEqual({ "--aq-radius-control": radii.xl, "--aq-radius-panel": radii.xl });
});
test("a page without a provider gets the default corners, focus ring, weights and compact heights", () => {
  expect(foundationVariables).toMatchObject({
    ...radiusVariables(),
    "--aq-focus-width": "2px",
    "--aq-focus-offset": "2px",
    "--aq-weight-label": "550",
    "--aq-weight-strong": "600",
    "--aq-control-compact-xs": "1.5rem",
    "--aq-control-fixed-xs": "1.5rem",
    "--aq-control-fixed-sm": "1.75rem",
  });
});
