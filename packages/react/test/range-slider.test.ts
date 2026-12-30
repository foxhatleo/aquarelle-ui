import { expect, test } from "vitest";

import { thumbLimit } from "../src/state/range-slider.js";

test("range boundaries leave the opposite endpoint fixed and respect the allowed span", () => {
  expect(thumbLimit({}, [12, 58], 0, true)).toBe(48);
  expect(thumbLimit({}, [12, 58], 1, false)).toBe(22);
  const options = { min: -5, max: 80, minRange: 5, maxRange: 23, step: 2 };
  expect(thumbLimit(options, [1, 17], 0, false)).toBe(-5);
  expect(thumbLimit(options, [1, 17], 0, true)).toBe(11);
  expect(thumbLimit(options, [1, 17], 1, true)).toBe(23);
  expect(thumbLimit({ minRange: 0.1, step: 0.1 }, [0.2, 0.4], 0, true)).toBe(0.3);
});

test("restricted endpoints use the available marks in the domain", () => {
  const marks = [0, 10, 20, 60, 100].map((value) => ({ value }));
  expect(thumbLimit({ marks, restrictToMarks: true }, [10, 60], 0, true)).toBe(20);
  expect(thumbLimit({ marks, restrictToMarks: true, domain: [5, 85] }, [10, 60], 1, true)).toBe(60);
  expect(thumbLimit({ marks, restrictToMarks: true, domain: [5, 85] }, [10, 60], 0, false)).toBe(10);
});
