import { expect, test } from "vitest";
import { commands } from "vitest/browser";

import { RingProgress, type RingProgressProps } from "../src/index.js";
import { render } from "./render.js";

const ring = () => document.querySelector(".mantine-RingProgress-root")!;
/** The track is the first circle. */
const sections = () => Array.from(ring().querySelectorAll("circle")).slice(1);
const share = (value: number) => ({ value, color: "jade" }) as const;
/** Where each section starts and ends along the ring in pixels, with its round ends. */
function edges() {
  return sections()
    .filter((circle) => getComputedStyle(circle).visibility === "visible")
    .map((circle) => {
      const around = 2 * Math.PI * circle.r.baseVal.value;
      const { strokeDasharray, strokeDashoffset, strokeWidth } = getComputedStyle(circle);
      const end = parseFloat(strokeWidth) / 2;
      const start = ((100 - parseFloat(strokeDashoffset)) / 100) * around - end;
      return { start, end: start + (parseFloat(strokeDasharray) / 100) * around + 2 * end, around };
    });
}

test("every section has round ends with a small gap to the next one", async () => {
  await render(<RingProgress sections={[45, 30, 20, 5].map(share)} />);
  for (const circle of sections()) expect(getComputedStyle(circle).strokeLinecap).toBe("round");
  const found = edges();
  expect(found).toHaveLength(4);
  expect(found[0]!.start).toBeCloseTo(0, 1);
  for (const [i, { end }] of found.entries()) expect((found[i + 1]?.start ?? found[0]!.around) - end).toBeCloseTo(2, 1);
});

test("the track goes all the way round below the sections", async () => {
  await render(<RingProgress sections={[share(62)]} />);
  expect(getComputedStyle(ring().querySelector("circle")!).strokeDasharray).toBe("none");
});

test("the ring is as thick as a tenth of its size, and its label stays inside", async () => {
  const { rerender } = await render(null);
  for (const size of [60, 120, 200]) {
    await rerender(<RingProgress size={size} sections={[share(62)]} label="62% of the import" />);
    expect(parseFloat(getComputedStyle(sections()[0]!).strokeWidth)).toBeCloseTo(size / 10, 1);
    const [outer, label] = [ring(), document.querySelector(".mantine-RingProgress-label")!].map((element) =>
      element.getBoundingClientRect(),
    );
    expect(label!.left - outer!.left).toBeGreaterThanOrEqual(size / 10);
    expect(outer!.right - label!.right).toBeCloseTo(label!.left - outer!.left, 0);
  }
});

test("nothing, a little, nearly all and all of it look different", async () => {
  const { rerender } = await render(<RingProgress sections={[share(0)]} />);
  expect(edges()).toEqual([]);
  await rerender(<RingProgress sections={[share(0.5)]} />);
  // A dot as wide as the ring is thick.
  await expect.poll(() => edges()[0]!.end - edges()[0]!.start).toBeCloseTo(12, 1);
  await rerender(<RingProgress sections={[share(99.9)]} />);
  await expect.poll(() => edges()[0]!.around - edges()[0]!.end).toBeCloseTo(2, 1);
  await rerender(<RingProgress sections={[share(100)]} />);
  await expect.poll(() => getComputedStyle(sections()[0]!).strokeDasharray.replaceAll("px", "")).toBe("100, 0");
});

test.for([
  { name: "one share", props: { sections: [share(62)], "aria-label": "Import" }, role: "progressbar", value: "62" },
  { name: "several", props: { sections: [share(40), share(20)], "aria-label": "Disk" }, role: "group", value: null },
  { name: "no name", props: { sections: [share(62)] }, role: null, value: null },
] satisfies { name: string; props: RingProgressProps; role: string | null; value: string | null }[])(
  "a ring has the role that its name needs: $name",
  async ({ props, role, value }) => {
    await render(<RingProgress {...props} label="Notes" />);
    expect(ring().getAttribute("role")).toBe(role);
    expect(ring().getAttribute("aria-valuenow")).toBe(value);
    expect(await commands.audit()).toEqual([]);
  },
);
