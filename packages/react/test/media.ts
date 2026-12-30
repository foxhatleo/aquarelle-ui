import { expect, onTestFinished } from "vitest";

/**
 * Apply the rules for a device the test browsers cannot imitate until the test ends. The test file imports the styles.
 * `selector` keeps to the rules of one component.
 */
export function applyMedia(condition: RegExp, selector: string) {
  const found = Array.from(document.styleSheets)
    .flatMap((sheet) => Array.from(sheet.cssRules))
    .flatMap((rule) => (rule instanceof CSSLayerBlockRule ? Array.from(rule.cssRules) : []))
    .filter((rule): rule is CSSMediaRule => rule instanceof CSSMediaRule && rule.cssText.includes(selector))
    .filter(({ media }) => condition.test(media.mediaText));
  expect(found.length).toBeGreaterThan(0);
  for (const { media } of found) {
    const query = media.mediaText;
    media.mediaText = "all";
    onTestFinished(() => {
      media.mediaText = query;
    });
  }
}
