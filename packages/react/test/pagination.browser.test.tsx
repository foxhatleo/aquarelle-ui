import { beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import { Pagination } from "../src/index.js";
import { all, blend, parkPointer, schemes, token } from "./contrast.js";
import { applyMedia } from "./media.js";
import { render } from "./render.js";

beforeEach(() => page.viewport(1000, 800));

const button = (name: string) =>
  all("button").find((item) => item.textContent === name || item.getAttribute("aria-label") === name)!;
const look = (item: Element) => {
  const { backgroundColor, borderWidth, color, fontWeight, opacity } = getComputedStyle(item);
  return { fill: backgroundColor, borderWidth, color, fontWeight, opacity };
};

for (const appearance of schemes) {
  test(`${appearance} page numbers and arrows are plain until someone points at them`, async () => {
    await parkPointer();
    await render(<Pagination total={5} defaultValue={2} withEdges mt={40} />, { appearance });
    expect(all("button")).toHaveLength(9);
    for (const item of all("button:not([aria-current])")) {
      const { fill, borderWidth, fontWeight } = look(item);
      const name = item.textContent || item.getAttribute("aria-label")!;
      expect.soft([borderWidth, fontWeight], name).toEqual(["0px", "400"]);
      expect.soft(blend("#123456", fill), name).toEqual(blend("#123456"));
    }
    const current = look(button("2"));
    expect(current).toMatchObject({ borderWidth: "0px", fontWeight: "600", opacity: "1" });
    expect([current.fill, current.color]).toEqual([token("--aq-accent-subtle"), token("--aq-on-accent-subtle")]);
    expect(button("2").getAttribute("aria-current")).toBe("page");
    // The weight tells the current page from a hovered one when the fills look alike.
    await userEvent.hover(button("4"));
    await expect.poll(() => look(button("4")).fill).toBe(token("--aq-surface-hover"));
    expect(look(button("4")).fontWeight).toBe("400");
    await parkPointer();
  });

  test(`${appearance} disabled pages keep a legible color and the current one its mark`, async () => {
    await render(<Pagination total={3} defaultValue={2} disabled />, { appearance });
    for (const item of all("button"))
      expect.soft(look(item)).toMatchObject({ color: token("--aq-text-disabled"), opacity: "1" });
    expect(look(button("2"))).toMatchObject({ fill: token("--aq-accent-subtle"), fontWeight: "600" });
  });
}

for (const [total, size] of [
  [12, "sm"],
  [120, "sm"],
  [120, "md"],
  [120, "xl"],
] as const)
  test(`a ${size} row of ${total} pages keeps its place while the page changes`, async () => {
    const { rerender } = await render(null);
    const places = [];
    for (const value of [1, 2, 6, 9, 10, 11, Math.ceil(total / 2), total - 1, total]) {
      await rerender(<Pagination total={total} value={value} size={size} />);
      places.push(
        all("button, .mantine-Pagination-dots").map((item) => {
          const { left, width } = item.getBoundingClientRect();
          return [Math.round(left), Math.round(width)];
        }),
      );
    }
    for (const place of places) expect.soft(place).toEqual(places[0]);
  });

for (const layout of ["responsive", "default"] as const)
  test(`numbers are close together and the arrows a little apart in the ${layout} layout`, async () => {
    await render(<Pagination total={3} layout={layout} withEdges />);
    const boxes = all("button").map((item) => item.getBoundingClientRect());
    const gaps = boxes.slice(1).map(({ left }, index) => Math.round(left - boxes[index]!.right));
    expect(gaps).toEqual([8, 5, 2, 2, 5, 8]);
  });

test("numbers and arrows keep a large target for a finger", async () => {
  await render(<Pagination total={120} defaultValue={100} size="sm" />);
  applyMedia(/pointer: coarse/, ".aq-page");
  for (const item of all("button")) {
    const { width, height } = item.getBoundingClientRect();
    expect.soft(Math.min(width, height), item.textContent!).toBeGreaterThanOrEqual(44);
  }
});

test("other content than a number fits", async () => {
  await render(
    <Pagination.Root total={3}>
      <Pagination.Control>Every record</Pagination.Control>
    </Pagination.Root>,
  );
  const words = button("Every record");
  expect(words.scrollWidth).toBeLessThanOrEqual(words.clientWidth);
});
