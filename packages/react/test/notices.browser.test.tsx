import { expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { NotificationQueue, type Notice } from "../src/feedback/index.js";
import { render } from "./render.js";

const close = (name: string) => page.getByRole("button", { name: `Dismiss ${name}` });
const rows = () => Array.from(document.querySelectorAll("ol [data-aq-message]"), (message) => message.textContent);
function actionable(log: string[]): Notice[] {
  return ["A", "B", "C"].map((id) => ({
    id,
    message: id,
    tone: "neutral",
    action: { label: "Undo", run: () => log.push("undo " + id) },
  }));
}

test("clearing notices with the keyboard moves between Dismiss buttons and runs no action", async () => {
  const log: string[] = [];
  await render(<NotificationQueue defaultItems={actionable(log)} />);
  (close("A").element() as HTMLElement).focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(close("B")).toHaveFocus();
  await userEvent.keyboard("{Enter}");
  await expect.element(close("C")).toHaveFocus();
  await userEvent.keyboard(" ");
  await expect.element(page.getByRole("list", { name: "Notifications" })).toHaveFocus();
  expect(log).toEqual([]);
});

test("holding Enter clears a single notice", async () => {
  const log: string[] = [];
  await render(<NotificationQueue defaultItems={actionable(log)} />);
  const keys: boolean[] = [];
  const watch = (event: KeyboardEvent) => keys.push(event.repeat);
  window.addEventListener("keydown", watch);
  (close("A").element() as HTMLElement).focus();
  await userEvent.keyboard("{Enter>3/}");
  window.removeEventListener("keydown", watch);
  expect(keys).toEqual([false, true, true]);
  await expect.element(close("B")).toHaveFocus();
  expect(rows()).toHaveLength(2);
  expect(log).toEqual([]);
});

const timed: Notice[] = ["A", "B"].map((id) => ({ id, message: id, tone: "success", timeout: 1000 }));
test("dismissing one timed notice with the mouse lets the next one expire", async () => {
  await render(
    <>
      <NotificationQueue defaultItems={timed.map((item, i) => (i ? item : { ...item, timeout: 0 }))} />
      <button>Elsewhere</button>
    </>,
  );
  await userEvent.click(close("A"));
  await userEvent.hover(page.getByRole("button", { name: "Elsewhere" }));
  await expect.poll(rows, { timeout: 3000 }).not.toContain("B");
});

test("a click after clearing a notice with the keyboard lets the next one expire", async () => {
  const items = ["A", "B", "C"].map((id): Notice => ({
    ...timed[0]!,
    id,
    message: id,
    timeout: id === "C" ? 1000 : 0,
  }));
  await render(
    <>
      <NotificationQueue defaultItems={items} />
      <button>Elsewhere</button>
    </>,
  );
  (close("A").element() as HTMLElement).focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(close("B")).toHaveFocus();
  await userEvent.click(close("B"));
  await expect.element(page.getByRole("list", { name: "Notifications" })).toHaveFocus();
  await userEvent.hover(page.getByRole("button", { name: "Elsewhere" }));
  await expect.poll(rows, { timeout: 3000 }).not.toContain("C");
});

/** A tap enters without leaving. Browsers follow the pointer event with a mouse event. */
function tap(node: Element) {
  const init = { bubbles: true, relatedTarget: document.body };
  node.dispatchEvent(new PointerEvent("pointerover", { ...init, pointerType: "touch" }));
  node.dispatchEvent(new MouseEvent("mouseover", init));
}
test("focus and a resting mouse pause a notice, but a tap does not", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
  onTestFinished(() => void vi.useRealTimers());
  // Let React commit the pause before time moves.
  const settle = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  async function wait() {
    await settle();
    vi.advanceTimersByTime(1500);
    await settle();
  }
  // Expiring notices leave from the end, so the others do not move below the pointer.
  const items = ["Hovered", "Focused", "Tapped"].map((id) => ({ ...timed[0]!, id, message: id }));
  await render(<NotificationQueue defaultItems={items} />);
  const field = close("Focused").element() as HTMLElement;
  await userEvent.hover(page.getByText("Hovered"));
  tap(page.getByText("Tapped").element());
  field.focus();
  await wait();
  expect(rows()).toEqual(["Hovered", "Focused"]);
  field.blur();
  await wait();
  expect(rows()).toEqual(["Hovered"]);
});
