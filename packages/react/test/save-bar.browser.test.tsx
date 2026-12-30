import "../src/styles/styles.css";
import "../src/forms/styles.css";
import type { SubmitEvent } from "react";
import { expect, test, vi } from "vitest";
import { commands, page, userEvent } from "vitest/browser";

import { SaveBar, type SaveBarProps } from "../src/forms/index.js";
import { Button } from "../src/index.js";
import { parkPointer } from "./contrast.js";
import { render } from "./render.js";

const button = (name: string) => page.getByRole("button", { name, exact: true }).element();
const box = (element: Element) => element.getBoundingClientRect();
const place = (name: string) => {
  const { x, y, width } = box(button(name));
  return { x, y, width };
};
const bar = (props: SaveBarProps) => (
  <div style={{ padding: 16 }}>
    <SaveBar {...props} />
  </div>
);
const states: SaveBarProps[] = [
  {},
  { status: "Unsaved changes" },
  { status: "Initial values restored. Unsaved changes." },
  { status: "Saving…", pending: true },
  { status: "Changes saved", statusTone: "success", disabled: true },
];

for (const direction of ["ltr", "rtl"] as const) {
  for (const width of [1000, 375, 320]) {
    test(`the actions stay where they are at ${width}px in ${direction}, whatever the status says`, async () => {
      await page.viewport(width, 700);
      const { rerender, container } = await render(bar({}), { direction });
      const [reset, save] = [place("Reset"), place("Save changes")];
      expect(reset.y).toBe(save.y);
      // Save comes last, at the end of the row.
      expect(direction === "rtl" ? save.x : width - save.x - save.width).toBeCloseTo(16, 0);
      // Without a status the bar holds one row of buttons and nothing else.
      const empty = box(container.querySelector(".aq-save")!);
      expect(empty.bottom - box(button("Reset")).bottom).toBeLessThanOrEqual(1);
      for (const state of states) {
        await rerender(bar(state));
        expect({ state, reset: place("Reset"), save: place("Save changes") }).toEqual({ state, reset, save });
        expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width);
      }
    });
  }
}

test("a short status shares the row with the actions, also on a phone", async () => {
  for (const width of [1000, 375]) {
    await page.viewport(width, 700);
    const { unmount } = await render(bar({ status: "Unsaved" }));
    const [status, save] = [box(page.getByText("Unsaved").element()), box(button("Save changes"))];
    expect(Math.abs((status.top + status.bottom) / 2 - (save.top + save.bottom) / 2)).toBeLessThanOrEqual(3);
    expect(getComputedStyle(page.getByRole("status").element()).fontSize).toBe("14px");
    await unmount();
  }
});

test("a long status wraps beside the actions on a phone instead of moving below them", async () => {
  await page.viewport(375, 700);
  await render(bar({ status: "Initial values restored. Unsaved changes.", statusTone: "warning" }));
  const [status, reset] = [box(page.getByRole("status").element()), box(button("Reset"))];
  expect(status.top).toBeCloseTo(reset.top, 0);
  expect(status.right).toBeLessThanOrEqual(reset.left);
});

test("long translated actions wrap inside a narrow bar", async () => {
  await page.viewport(320, 700);
  await render(bar({ status: "Nicht gespeichert", labels: { save: "Änderungen speichern", reset: "Zurücksetzen" } }));
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
});

test("a pending save keeps the primary fill, shows a loader and does nothing", async () => {
  await parkPointer();
  const submit = vi.fn((event: SubmitEvent) => event.preventDefault());
  const reset = vi.fn();
  const form = (pending: boolean) => (
    <form onSubmit={submit} onReset={reset}>
      <input aria-label="Station" />
      <Button>Reference</Button>
      <SaveBar pending={pending} status={pending ? "Saving…" : "Unsaved changes"} />
    </form>
  );
  const { rerender } = await render(form(false));
  const save = button("Save changes") as HTMLElement;
  save.focus();
  await rerender(form(true));
  expect(document.activeElement).toBe(save);
  expect(getComputedStyle(save).backgroundColor).toBe(getComputedStyle(button("Reference")).backgroundColor);
  const loader = save.querySelector(".mantine-Button-loader")!;
  await expect.poll(() => getComputedStyle(loader).opacity).toBe("1");
  expect(save).toHaveAttribute("aria-busy", "true");
  expect(save).toHaveAttribute("aria-disabled", "true");
  await userEvent.keyboard("{Enter}");
  save.click();
  (button("Reset") as HTMLElement).click();
  (page.getByLabelText("Station").element() as HTMLElement).focus();
  await userEvent.keyboard("{Enter}");
  expect(submit).not.toHaveBeenCalled();
  expect(reset).not.toHaveBeenCalled();
  expect(await commands.audit()).toEqual([]);
});

test("a status can carry a tone with its mark", async () => {
  const { rerender, container } = await render(bar({ status: "Changes saved", statusTone: "success" }));
  expect(page.getByRole("status").element().querySelector("[data-tone=success] svg")).not.toBeNull();
  await rerender(bar({ statusTone: "success" }));
  // No mark without words.
  expect(container.querySelector("svg")).toBeNull();
});
