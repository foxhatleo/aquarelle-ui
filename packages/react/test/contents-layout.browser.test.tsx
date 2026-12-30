import "../src/editorial/styles.css";
import { expect, test } from "vitest";

import { TableOfContents } from "../src/editorial/index.js";
import { render } from "./render.js";

const items = [
  { id: "arrival", label: "Arrival" },
  { id: "calibration", label: "How the survey teams calibrated each staff gauge" },
  { id: "readings", label: "Readings" },
  { id: "thresholds", label: "Hochwasserschutzmaßnahmenverordnungen" },
];

for (const direction of ["ltr", "rtl"] as const)
  for (const width of [320, 220, 150])
    test(`numbers stay on one line beside long labels at ${width}px in ${direction}`, async () => {
      const { container } = await render(
        <div style={{ width }}>
          <TableOfContents items={items} />
        </div>,
        { direction },
      );
      const rows = Array.from(container.querySelectorAll("li"));
      const starts = rows.map((row) => {
        const { left, right } = row.querySelector("a")!.getBoundingClientRect();
        return Math.round((direction === "ltr" ? left : right) * 10) / 10;
      });
      expect(new Set(starts).size, starts.join(", ")).toBe(1);
      for (const row of rows) {
        const number = getComputedStyle(row, "::before");
        expect(parseFloat(number.height)).toBeLessThanOrEqual(parseFloat(getComputedStyle(row).lineHeight) + 1);
      }
      const nav = container.querySelector("nav")!;
      expect(nav.scrollWidth).toBeLessThanOrEqual(nav.clientWidth);
      // The long labels have wrapped, so the check above means something.
      expect(rows[1]!.offsetHeight).toBeGreaterThan(rows[0]!.offsetHeight * 1.5);
    });
