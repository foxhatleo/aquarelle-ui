import { expect, test } from "vitest";

import { Checkbox, Radio } from "../src/index.js";
import { all, contrast, schemes, token } from "./contrast.js";
import { render } from "./render.js";

const colors = [undefined, "jade", "amber", "danger", "neutral"] as const;
const ink = (element: Element) => getComputedStyle(element).color;

for (const appearance of schemes)
  test(`the mark of an outline choice stands out from its empty ${appearance} box`, async () => {
    await render(
      colors.map((color) => {
        const look = { variant: "outline", ...(color && { color }) } as const;
        return (
          <div key={color ?? "accent"} data-color={color ?? "accent"}>
            <Checkbox aria-label="Tide" defaultChecked {...look} />
            <Checkbox aria-label="Wind" indeterminate {...look} />
            <Checkbox.Indicator checked {...look} />
            <Radio aria-label="Coast" defaultChecked {...look} />
          </div>
        );
      }),
      { appearance },
    );
    const marks = all("[data-color] svg");
    expect(marks).toHaveLength(colors.length * 4);
    for (const mark of marks) {
      const name = `${mark.closest("[data-color]")!.getAttribute("data-color")} ${mark.previousElementSibling?.getAttribute("aria-label")}`;
      expect.soft(contrast(ink(mark), token("--aq-bg")), name).toBeGreaterThanOrEqual(3);
    }
  });
