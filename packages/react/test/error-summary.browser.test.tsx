import "../src/styles/styles.css";
import "../src/forms/styles.css";
import { expect, test } from "vitest";
import { page } from "vitest/browser";

import { ErrorSummary } from "../src/forms/index.js";
import { Alert } from "../src/index.js";
import { applyMedia } from "./media.js";
import { render } from "./render.js";

const errors = ["Enter a name.", "Enter a first day."].map((message, i) => ({ id: "field-" + i, message }));
const box = (element: Element) => element.getBoundingClientRect();
const summary = () => document.querySelector(".aq-errors")!;
/** Where the glyphs of an element start, which is on the right in a right-to-left layout. */
function start(element: Element) {
  const range = document.createRange();
  range.selectNodeContents(element);
  const { left, right } = range.getBoundingClientRect();
  return document.dir === "rtl" || getComputedStyle(element).direction === "rtl" ? right : left;
}

for (const appearance of ["light", "dark"] as const)
  test(`an error summary looks like a danger alert in ${appearance}`, async () => {
    await render(
      <>
        <ErrorSummary errors={errors} title="Check two fields" />
        <Alert color="danger" title="Check the station">
          Enter a code.
        </Alert>
      </>,
      { appearance },
    );
    const alert = document.querySelector(".aq-alert")!;
    const look = (root: Element, title: Element, message: Element) => {
      const { backgroundColor, borderTopColor, borderInlineStartWidth, borderRadius } = getComputedStyle(root);
      const [icon, words] = [root.querySelector("svg")!, getComputedStyle(message)];
      return {
        surface: [backgroundColor, borderTopColor, borderInlineStartWidth, borderRadius],
        icon: [getComputedStyle(icon).color, box(icon).width, icon.innerHTML],
        title: [getComputedStyle(title).color, getComputedStyle(title).fontSize],
        // Its color is that of other text, while an alert keeps Mantine's white in dark.
        words: [words.fontSize, words.lineHeight],
        gap: Math.round(start(title) - box(icon).right),
        level: Math.round(box(icon).top + box(icon).height / 2 - box(title).top - box(title).height / 2),
      };
    };
    expect(look(summary(), summary().querySelector("strong")!, summary().querySelector("a")!)).toEqual(
      look(alert, alert.querySelector(".mantine-Alert-label")!, alert.querySelector(".aq-alert-message")!),
    );
    expect(getComputedStyle(summary()).padding).toBe("12px");
    expect(getComputedStyle(summary().querySelector("a")!).color).toBe(getComputedStyle(document.body).color);
  });

for (const direction of ["ltr", "rtl"] as const)
  test(`one error starts below the title without a bullet, and several have bullets there in ${direction}`, async () => {
    const { rerender } = await render(<ErrorSummary errors={errors.slice(0, 1)} />, { direction });
    const title = () => summary().querySelector("strong")!;
    const list = () => summary().querySelector("ul")!;
    const link = () => summary().querySelector("a")!;
    expect(start(link())).toBeCloseTo(start(title()), 0);
    expect(getComputedStyle(list()).listStyleType).toBe('""');
    // One line of the title and 8px.
    expect(box(list()).top - box(title().parentElement!).top).toBeCloseTo(29, 0);

    await rerender(<ErrorSummary errors={errors} />);
    expect(getComputedStyle(list()).listStyleType).toBe("disc");
    // The browser alone would leave 40px for them.
    const indent = Math.abs(start(link()) - start(title()));
    expect(indent).toBeGreaterThan(12);
    expect(indent).toBeLessThan(20);
    await expect.element(page.getByRole("list")).toBeVisible();
  });

test("each error has 44px for a finger, and the box grows no other space for it", async () => {
  await render(<ErrorSummary errors={errors} />);
  applyMedia(/pointer: coarse/, ".aq-errors");
  const [first, second] = Array.from(summary().querySelectorAll("a"), box);
  expect(first!.height).toBeCloseTo(44, 0);
  expect(second!.top).toBeCloseTo(first!.bottom, 0);
  expect(box(summary()).bottom - second!.bottom).toBeLessThan(6);
});
