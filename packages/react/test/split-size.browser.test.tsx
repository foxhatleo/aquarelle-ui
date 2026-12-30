import { expect, test } from "vitest";
import { page } from "vitest/browser";

import "../src/workspace/styles.css";
import { SplitView } from "../src/workspace/index.js";
import { serve } from "./render.js";

const divider = () => page.getByRole("separator", { name: "List width" }).element() as HTMLElement;
/** The share of the space beside the divider that the first pane takes, as a percentage. */
function share() {
  const [first, last] = Array.from(
    divider().parentElement!.querySelectorAll(":scope > div:not([role])"),
    (pane) => pane.getBoundingClientRect().width,
  );
  return (100 * first!) / (first! + last!);
}

for (const direction of ["ltr", "rtl"] as const) {
  test(`a split has its size before the page hydrates in ${direction}`, async () => {
    await page.viewport(1000, 800);
    const { hydrate } = await serve(
      <div dir={direction}>
        <SplitView label="List width" defaultSize={70} primary="Stations">
          Readings
        </SplitView>
      </div>,
      { direction },
    );
    expect(share()).toBeCloseTo(70, 0);
    expect(divider()).toHaveAttribute("aria-valuenow", "70");
    const errors = await hydrate();
    expect(share()).toBeCloseTo(70, 0);
    expect(errors()).toEqual([]);
  });
}
