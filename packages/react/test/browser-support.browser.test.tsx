import { expect, test } from "vitest";
import { server } from "vitest/browser";

// docs/INTEGRATION.md lists these under Browser support. Update the lists together.
const required = {
  "cascade layers": () => "CSSLayerBlockRule" in window,
  "nested rules": () => CSS.supports("selector(&)"),
  "@scope": () => "CSSScopeRule" in window,
  "custom properties": () => CSS.supports("--probe", "0"),
  "@property": () => "CSSPropertyRule" in window,
  "@starting-style": () => "CSSStartingStyleRule" in window,
  "logical properties": () => CSS.supports("inset-inline-start", "0"),
  "transition-behavior": () => CSS.supports("transition-behavior", "allow-discrete"),
  "translate and scale": () => CSS.supports("translate", "1px 2px") && CSS.supports("scale", "0.5"),
  ":has()": () => CSS.supports("selector(:has(a))"),
  ":is() and :where()": () => CSS.supports("selector(:is(a) :where(b))"),
  "::details-content": () => CSS.supports("selector(::details-content)"),
  "light-dark()": () => CSS.supports("color", "light-dark(red, blue)"),
  "color-mix()": () => CSS.supports("color", "color-mix(in srgb, red, blue)"),
  "round()": () => CSS.supports("max-height", "round(down, 3rem, 1lh)"),
  masks: () => CSS.supports("mask", "linear-gradient(red, transparent) 0 0 / 100% 50%"),
  "clip-path": () => CSS.supports("clip-path", "inset(50%)"),
  "overflow: clip": () => CSS.supports("overflow", "clip"),
  "container queries": () => CSS.supports("container-type", "inline-size"),
  "dvh and lh": () => CSS.supports("height", "calc(1dvh + 1lh)"),
};
const gaps: Record<string, readonly string[]> = {
  "text-wrap: pretty": ["firefox"],
  "forced-color-adjust: none": ["webkit"],
  "orphans: 3": ["firefox"],
  "widows: 3": ["firefox"],
};

test("the engine has every feature that the styles need", () => {
  expect(Object.entries(required).flatMap(([feature, supported]) => (supported() ? [] : [feature]))).toEqual([]);
});

for (const [feature, engines] of Object.entries(gaps))
  test(`the engines without ${feature} are the documented ones`, () => {
    expect(CSS.supports(feature)).toBe(!engines.includes(server.browser));
  });
