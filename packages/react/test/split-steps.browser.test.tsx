import { useState } from "react";
import { beforeEach, expect, test, vi } from "vitest";
import { commands, page, userEvent } from "vitest/browser";

import "../src/workspace/styles.css";
import { SplitView, type SplitViewProps } from "../src/workspace/index.js";
import { render } from "./render.js";

type Report = (percent: number) => void;
const divider = () => page.getByRole("separator", { name: "List width" });
const view = (props: Partial<SplitViewProps> = {}, direction = "ltr", width = 1000) => (
  <div dir={direction} style={{ inlineSize: width }}>
    <SplitView {...({ label: "List width", primary: "Stations", children: "Readings", ...props } as SplitViewProps)} />
  </div>
);
beforeEach(async () => {
  await page.viewport(1040, 800);
  await commands.parkPointer();
});

test("a double-click returns to the first size and a single click changes nothing", async () => {
  const [onSizeChange, onSizeChangeEnd] = [vi.fn<Report>(), vi.fn<Report>()];
  function Page() {
    const [size, set] = useState(42);
    return view({
      size,
      onSizeChange: (next) => {
        onSizeChange(next);
        set(next);
      },
      onSizeChangeEnd,
    } as Partial<SplitViewProps>);
  }
  await render(<Page />);
  await userEvent.click(divider());
  expect(onSizeChange).not.toHaveBeenCalled();
  await userEvent.keyboard("{Home}");
  await userEvent.dblClick(divider());
  await expect.element(divider()).toHaveAttribute("aria-valuenow", "42");
  expect(onSizeChange.mock.lastCall).toEqual([42]);
  expect(onSizeChangeEnd.mock.lastCall).toEqual([42]);
  const calls = onSizeChange.mock.calls.length;
  await userEvent.dblClick(divider());
  expect(onSizeChange).toHaveBeenCalledTimes(calls);
});

test("the divider stays one tab stop with a full touch target", async () => {
  await render(view());
  const rect = divider().element().getBoundingClientRect();
  expect(Math.min(rect.width, rect.height)).toBeGreaterThanOrEqual(44);
  await userEvent.keyboard("{Tab}");
  await expect.element(divider()).toHaveFocus();
  await userEvent.keyboard("{Tab}");
  expect(document.querySelector(".aq-split")).not.toContainElement(document.activeElement as HTMLElement);
  expect(await commands.audit()).toEqual([]);
});

test("Escape and leaving the divider cancel placement without resizing", async () => {
  const onSizeChangeEnd = vi.fn();
  await render(view({ onSizeChangeEnd }));
  for (const key of ["{Escape}", "{Tab}"]) {
    await userEvent.click(divider());
    await expect.element(divider()).toHaveAttribute("data-placing");
    await userEvent.keyboard(key);
    await expect.element(divider()).not.toHaveAttribute("data-placing");
  }
  expect(onSizeChangeEnd).not.toHaveBeenCalled();
});

test("stacking the panes cancels placement and moves focus to the split", async () => {
  const { rerender } = await render(view());
  await userEvent.click(divider());
  await expect.element(divider()).toHaveAttribute("data-placing");
  await rerender(view({}, "ltr", 400));
  await expect.poll(() => document.activeElement).toBe(document.querySelector(".aq-split"));
  await rerender(view());
  await expect.element(divider()).not.toHaveAttribute("data-placing");
});

for (const direction of ["ltr", "rtl"])
  test(`a second click places the divider once in ${direction}`, async () => {
    const onSizeChange = vi.fn();
    const onSizeChangeEnd = vi.fn();
    await render(view({ defaultSize: 40, onSizeChange, onSizeChangeEnd }, direction));
    const bar = divider().element();
    const left = bar.getBoundingClientRect().left;
    await userEvent.click(divider());
    const send = (type: string) =>
      bar.dispatchEvent(
        new PointerEvent(type, {
          clientX: left + 22 + 95.6,
          bubbles: true,
          detail: 1,
        }),
      );
    send("pointermove");
    expect(onSizeChange).not.toHaveBeenCalled();
    expect(bar.getBoundingClientRect().left).toBe(left);
    send("click");
    const expected = direction === "ltr" ? 50 : 30;
    await expect.element(divider()).toHaveAttribute("aria-valuenow", String(expected));
    expect(onSizeChange).toHaveBeenCalledTimes(1);
    expect(onSizeChangeEnd.mock.calls).toEqual(onSizeChange.mock.calls);
    expect(bar.hasAttribute("data-placing")).toBe(false);
  });
