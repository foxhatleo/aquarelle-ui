import { expect, onTestFinished } from "vitest";

// The test browsers request reduced motion. Find the rules for normal motion so a test can turn them on.
const rules = () =>
  Array.from(document.styleSheets)
    .flatMap((sheet) => Array.from(sheet.cssRules))
    .flatMap((rule) => (rule instanceof CSSLayerBlockRule ? Array.from(rule.cssRules) : []))
    .filter(
      (rule): rule is CSSMediaRule => rule instanceof CSSMediaRule && rule.cssText.includes(".aq-reveal[data-visible"),
    );
/** Apply the motion of Reveal and Disclosure until the test ends. The test file imports their styles. */
export function allowMotion() {
  const found = rules();
  expect(found).toHaveLength(1);
  const [rule] = found;
  const query = rule!.media.mediaText;
  rule!.media.mediaText = "all";
  onTestFinished(() => {
    rule!.media.mediaText = query;
  });
}
