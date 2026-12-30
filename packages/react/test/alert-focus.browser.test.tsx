import { useEffect, useRef, useState, type ReactNode } from "react";
import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { Alert, Button, Modal, type AlertProps } from "../src/index.js";
import { render } from "./render.js";

const button = (name: string) => page.getByRole("button", { name, exact: true });
const alerts = () => document.querySelectorAll("[role=alert]");
/** Tab first, so the engines treat the focus as a keyboard reader's. Tab itself skips buttons in WebKit on macOS. */
async function reach() {
  await userEvent.keyboard("{Tab}");
  (button("Dismiss").element() as HTMLElement).focus();
}
async function dismiss() {
  await reach();
  await userEvent.keyboard("{Enter}");
}
const frames = async () => {
  for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
};
function Warning(props: Partial<AlertProps>) {
  return (
    <Alert title="Check the station code" withCloseButton closeButtonLabel="Dismiss" {...(props as AlertProps)}>
      Codes begin with NW.
    </Alert>
  );
}
function Controlled({ wait }: { wait?: number }) {
  const [visible, set] = useState(true);
  const change = (next: boolean) => (wait ? void setTimeout(() => set(next), wait) : set(next));
  return <Warning visible={visible} onVisibleChange={change} />;
}
function Removed() {
  const [shown, set] = useState(true);
  return shown && <Warning onClose={() => set(false)} />;
}
const owners: Record<string, ReactNode> = {
  "an alert": <Warning />,
  "a controlled alert": <Controlled />,
  "an alert that its owner removes later": <Controlled wait={120} />,
  "an alert that its parent removes": <Removed />,
};
for (const [name, ui] of Object.entries(owners)) {
  test(`dismissing ${name} with a key moves focus to the next control`, async () => {
    await render(
      <>
        <button>Before</button>
        {ui}
        <button disabled>Disabled</button>
        <button hidden>Hidden</button>
        <div inert>
          <button>Inert</button>
        </div>
        <button tabIndex={-1}>Skipped</button>
        <button>After</button>
      </>,
    );
    await dismiss();
    await expect.poll(alerts).toHaveLength(0);
    await expect.element(button("After")).toHaveFocus();
  });
  test(`dismissing ${name} with the mouse moves no focus`, async () => {
    const focused = vi.fn();
    await render(
      <>
        <button onFocus={focused}>Before</button>
        {ui}
        <input aria-label="Station" onFocus={focused} />
      </>,
    );
    await userEvent.click(button("Dismiss"));
    await expect.poll(alerts).toHaveLength(0);
    await frames();
    expect(focused).not.toHaveBeenCalled();
  });
}
test("focus moves back when nothing follows the alert", async () => {
  await render(
    <>
      <button>First</button>
      <button>Before</button>
      <Warning />
    </>,
  );
  await dismiss();
  await expect.element(button("Before")).toHaveFocus();
});
test("focus stays in the dialog around the alert", async () => {
  await render(
    <>
      <Modal title="Edit station" defaultOpened>
        <button>Save</button>
        <Warning />
      </Modal>
      <Modal title="Behind" keepMounted opened={false} onClose={() => {}}>
        <button>Other</button>
      </Modal>
      <button>Page</button>
    </>,
  );
  await expect.element(button("Dismiss")).toBeVisible();
  await dismiss();
  await expect.element(button("Save")).toHaveFocus();
});
test("an owner that keeps the alert keeps its focus", async () => {
  await render(
    <>
      <Warning visible onVisibleChange={() => {}} />
      <button>After</button>
    </>,
  );
  await dismiss();
  await frames();
  await expect.element(button("Dismiss")).toHaveFocus();
});
test("holding Enter does not press the control that receives focus", async () => {
  const press = vi.fn();
  await render(
    <>
      <Warning />
      <button onClick={press}>After</button>
    </>,
  );
  const enter = (repeat: boolean) =>
    document.activeElement!.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", repeat, bubbles: true, cancelable: true }),
    );
  await reach();
  await userEvent.keyboard("{Enter>}");
  await expect.element(button("After")).toHaveFocus();
  // A canceled key press does not click a button.
  expect(enter(true)).toBe(false);
  await userEvent.keyboard("{/Enter}");
  expect(press).not.toHaveBeenCalled();
  await userEvent.keyboard("{Enter}");
  expect(press).toHaveBeenCalledTimes(1);
});
function Host() {
  const [visible, set] = useState(true);
  const undo = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!visible) undo.current?.focus();
  }, [visible]);
  return (
    <>
      <Warning visible={visible} onVisibleChange={set} />
      <button>After</button>
      {!visible && <Button ref={undo}>Show again</Button>}
    </>
  );
}
test("a page that moves focus itself decides", async () => {
  await render(<Host />);
  await dismiss();
  await expect.element(button("Show again")).toHaveFocus();
  await frames();
  await expect.element(button("Show again")).toHaveFocus();
});
test("the caller's ref still receives the alert", async () => {
  const ref = { current: null as HTMLDivElement | null };
  const { rerender } = await render(<Warning ref={ref} />);
  expect(ref.current?.getAttribute("role")).toBe("alert");
  await rerender(null);
  expect(ref.current).toBe(null);
});
