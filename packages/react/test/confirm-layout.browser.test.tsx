import { expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import "../src/styles/styles.css";
import "../src/feedback/styles.css";
import { ConfirmDialog, type ConfirmDialogProps } from "../src/feedback/index.js";
import { render } from "./render.js";

const button = (name: string) => page.getByRole("button", { name, exact: true });
const box = (node: Element) => node.getBoundingClientRect();
const dialog = () => page.getByRole("dialog").element();
async function viewport(width: number, height: number) {
  const { innerWidth, innerHeight } = window;
  onTestFinished(() => page.viewport(innerWidth, innerHeight));
  await page.viewport(width, height);
}
function Delete(props: Partial<ConfirmDialogProps>) {
  return (
    <ConfirmDialog
      defaultOpened
      title="Delete station?"
      confirmLabel="Delete"
      tone="danger"
      onConfirm={() => {}}
      {...(props as object)}
    >
      {props.children ?? "Its readings stay in the archive."}
    </ConfirmDialog>
  );
}

for (const [width, dir] of [
  [1280, "ltr"],
  [1280, "rtl"],
  [320, "ltr"],
] as const)
  test(`a confirmation keeps its buttons in place while it works at ${width}px in ${dir}`, async () => {
    await viewport(width, 700);
    document.documentElement.dir = dir;
    onTestFinished(() => document.documentElement.removeAttribute("dir"));
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    onTestFinished(() => void vi.useRealTimers());
    let fail = () => {};
    const onConfirm = () => new Promise<void>((_, reject) => (fail = () => reject(new Error("Offline"))));
    await render(<Delete onConfirm={onConfirm} onError={() => {}} />);
    await expect.element(button("Delete")).toBeVisible();
    const confirm = button("Delete").element();
    const measure = () => {
      const { top, left, width: size } = box(confirm);
      return { top, left, size, ...(width === 1280 && { dialog: box(dialog()).height }) };
    };
    const colors = () => {
      const { color, backgroundColor } = getComputedStyle(confirm);
      return { color, backgroundColor };
    };
    const idle = measure();
    const danger = colors();
    await userEvent.click(button("Delete"));
    await expect.element(page.getByText("Working…")).toBeVisible();
    // Mantine mounts the spinner in a transition after the status text can already be visible.
    await expect.poll(() => confirm.querySelector(".mantine-Loader-root")).toBeVisible();
    expect(measure()).toEqual(idle);
    expect(colors()).toEqual(danger);
    vi.advanceTimersByTime(5000);
    await expect.element(button("Hide dialog")).toBeVisible();
    expect(measure()).toEqual(idle);
    const status = box(page.getByRole("status").element());
    const hide = box(button("Hide dialog").element());
    // A sentence in another direction still starts where the row does.
    const lines = page.getByRole("status").element().firstElementChild!.getClientRects();
    expect(dir === "ltr" ? lines[0]!.left - status.left : status.right - lines[0]!.right).toBeLessThan(1);
    if (width === 1280) {
      expect(status.top).toBeLessThan(hide.bottom);
      expect(dir === "ltr" ? status.right <= hide.left : hide.right <= status.left).toBe(true);
    } else expect(status.top).toBeGreaterThanOrEqual(hide.bottom);
    fail();
    await expect.element(page.getByRole("alert")).toBeVisible();
    expect(measure().top).toBe(idle.top);
  });

for (const [width, height] of [
  [375, 667],
  [320, 256],
] as const)
  test(`the buttons of a long confirmation stay in view at ${width}x${height}`, async () => {
    await viewport(width, height);
    const text = Array.from({ length: 20 }, (_, i) => (
      <p key={i}>
        Reading {i} belongs to this station and moves to the <a href={"#" + i}>archive {i}</a> with it.
      </p>
    ));
    await render(<Delete>{text}</Delete>);
    const cancel = button("Cancel");
    await expect.element(cancel).toHaveFocus();
    const shown = (node: Element) => {
      // A link can wrap, and the middle of its box can then lie outside it.
      const { x, y, width: w, height: h } = node.getClientRects()[0]!;
      return node.contains(document.elementFromPoint(x + w / 2, y + h / 2));
    };
    await expect.poll(() => shown(cancel.element())).toBe(true);
    expect(shown(button("Delete").element())).toBe(true);
    // A link that receives focus is not left behind the buttons.
    for (const link of document.querySelectorAll<HTMLElement>("[role=dialog] a")) {
      link.focus();
      expect(shown(link)).toBe(true);
    }
    expect(dialog().scrollWidth).toBe(dialog().clientWidth);
  });
