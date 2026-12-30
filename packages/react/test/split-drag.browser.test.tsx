import { useState } from "react";
import { beforeEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import "../src/workspace/styles.css";
import { SplitView, type SplitViewProps } from "../src/workspace/index.js";
import { render } from "./render.js";

type Report = (percent: number) => void;
const width = 1600;
const divider = () => page.getByRole("separator", { name: "List width" }).element() as HTMLElement;
const edge = () => divider().getBoundingClientRect().left;
const frame = () => new Promise(requestAnimationFrame);
const settle = () => frame().then(frame);
const view = (props: Partial<SplitViewProps>, direction = "ltr") => (
  <div dir={direction} style={{ inlineSize: width }}>
    <SplitView {...({ label: "List width", primary: "Stations", children: "Readings", ...props } as SplitViewProps)} />
  </div>
);
/** Events from a script cannot capture the pointer, so keep track of the capture here. */
function drag(x: number) {
  const bar = divider();
  let captured = false;
  bar.setPointerCapture = () => {
    captured = true;
  };
  bar.hasPointerCapture = () => captured;
  const send = (type: string, clientX: number) =>
    bar.dispatchEvent(new PointerEvent(type, { clientX, pointerId: 1, button: 0, bubbles: true }));
  send("pointerdown", x);
  return {
    move: (clientX: number) => send("pointermove", clientX),
    release: (clientX: number) => {
      send("pointerup", clientX);
      captured = false;
      send("lostpointercapture", clientX);
    },
  };
}
beforeEach(() => page.viewport(width + 40, 800));

for (const direction of ["ltr", "rtl"]) {
  test(`the divider stays under the pointer in ${direction}`, async () => {
    await render(view({ defaultSize: 40 }, direction));
    const start = edge();
    const { move, release } = drag(start + 2);
    for (let distance = 1; distance <= 40; distance++) {
      move(start + 2 + distance);
      // A busy engine can take more than a few frames to render a move.
      await expect.poll(() => Math.abs(edge() - start - distance), { interval: 5 }).toBeLessThanOrEqual(0.5);
    }
    release(start + 42);
    // Assistive technology gets a whole number, and the keys continue from it.
    const now = Number(divider().getAttribute("aria-valuenow"));
    expect(now).toBe(direction === "rtl" ? 37 : 43);
    expect(divider()).toHaveAttribute("aria-valuetext", now + "%");
    divider().focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(divider()).toHaveAttribute("aria-valuenow", String(direction === "rtl" ? now - 2 : now + 2));
  });
}

test("a press that does not move the divider reports nothing", async () => {
  const [onSizeChange, onSizeChangeEnd] = [vi.fn<Report>(), vi.fn<Report>()];
  await render(view({ defaultSize: 40, onSizeChange, onSizeChangeEnd }));
  const x = edge() + 2;
  const { move, release } = drag(x);
  move(x);
  move(x);
  release(x);
  expect(onSizeChange).not.toHaveBeenCalled();
  expect(onSizeChangeEnd).not.toHaveBeenCalled();
});

for (const owner of ["the component", "a controlled owner"]) {
  test(`a drag ends once with the last requested size when ${owner} holds it`, async () => {
    const [onSizeChange, onSizeChangeEnd] = [vi.fn<Report>(), vi.fn<Report>()];
    function Page() {
      const [size, setSize] = useState(40);
      const change = (next: number) => {
        onSizeChange(next);
        setSize(next);
      };
      return view({
        ...(owner === "the component" ? { defaultSize: 40 } : { size }),
        onSizeChange: owner === "the component" ? onSizeChange : change,
        onSizeChangeEnd,
      } as Partial<SplitViewProps>);
    }
    await render(<Page />);
    const x = edge() + 2;
    const { move, release } = drag(x);
    // All of this happens before React renders the first move.
    move(x + 30);
    move(x + 30);
    move(x + 60);
    move(x + 30);
    release(x + 30);
    expect(onSizeChange).toHaveBeenCalledTimes(3);
    const last = onSizeChange.mock.lastCall!;
    expect(onSizeChange.mock.calls[0]).toEqual(last);
    expect(onSizeChangeEnd.mock.calls).toEqual([last]);
    await settle();
    expect(edge()).toBeCloseTo(x - 2 + 30, 0);
  });
}

test("each key press that moves the divider reports its end", async () => {
  const [onSizeChange, onSizeChangeEnd] = [vi.fn<Report>(), vi.fn<Report>()];
  await render(view({ defaultSize: 40.4, onSizeChange, onSizeChangeEnd }));
  divider().focus();
  await userEvent.keyboard("{ArrowRight}{ArrowRight}{End}{End}{Home}");
  expect(onSizeChange.mock.calls).toEqual([[42], [44], [80], [20]]);
  expect(onSizeChangeEnd.mock.calls).toEqual(onSizeChange.mock.calls);
});

test("a key press repeats a request that the owner refused", async () => {
  const onSizeChange = vi.fn<Report>();
  await render(view({ size: 40, onSizeChange } as Partial<SplitViewProps>));
  divider().focus();
  await userEvent.keyboard("{ArrowRight}{ArrowRight}");
  expect(onSizeChange.mock.calls).toEqual([[42], [42]]);
});
