import { createRef, useState } from "react";
import { expect, onTestFinished, test, vi } from "vitest";
import { commands, page, userEvent } from "vitest/browser";

import "../src/styles/styles.css";
import "../src/feedback/styles.css";
import {
  ConfirmDialog,
  NotificationQueue,
  type Notice,
  type NotificationHandle,
  type NotificationQueueProps,
} from "../src/feedback/index.js";
import { Modal, Popover } from "../src/index.js";
import { measure } from "./contrast.js";
import { render, serve } from "./render.js";

const button = (name: string) => page.getByRole("button", { name, exact: true });
const list = () => document.querySelector<HTMLElement>("ol")!;
const box = (node: Element) => node.getBoundingClientRect();
const queue = createRef<NotificationHandle>();
const push = (...notices: Notice[]) => notices.forEach((notice) => queue.current!.push(notice));
const note = (id: string, props: Partial<Notice> = {}): Notice => ({ id, message: id, tone: "success", ...props });
const Floating = (props: Partial<NotificationQueueProps>) => (
  <NotificationQueue placement="bottom-end" handleRef={queue} {...(props as object)} />
);
async function viewport(width: number, height: number) {
  await page.viewport(width, height);
  onTestFinished(() => page.viewport(414, 896));
}
/** What a pointer would hit at the center of an element. */
function reachable(node: Element) {
  const { x, y, width, height } = box(node);
  const top = document.elementFromPoint(x + width / 2, y + height / 2);
  return !!top && node.contains(top);
}
const frames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
const modal = (name = "Edit account") => page.getByRole("dialog", { name });

test("a floating notice is on screen on a long page and moves nothing", async () => {
  await viewport(800, 600);
  await render(
    <>
      <div style={{ height: 1400 }}>Log</div>
      <Floating />
      <p id="after">After</p>
    </>,
  );
  const after = box(document.querySelector("#after")!).y;
  const height = document.documentElement.scrollHeight;
  push(note("Notes saved"));
  await expect.element(button("Dismiss Notes saved")).toBeVisible();
  const row = box(list().firstElementChild!);
  expect(row.top).toBeGreaterThan(300);
  expect(row.bottom).toBeLessThanOrEqual(600 - 16);
  expect(box(document.querySelector("#after")!).y).toBe(after);
  expect(document.documentElement.scrollHeight).toBe(height);
});

for (const dir of ["ltr", "rtl"] as const)
  test(`floating notices keep to the end edge of a ${dir} page and fit at 320px`, async () => {
    document.documentElement.dir = dir;
    onTestFinished(() => document.documentElement.removeAttribute("dir"));
    await viewport(1000, 600);
    const items = [note("Notes saved")];
    const { rerender } = await render(<Floating items={items} />);
    await vi.waitFor(() => expect(list()).not.toBeNull());
    const row = () => box(list().firstElementChild!);
    expect(row().width).toBeCloseTo(384, 0);
    expect(dir === "ltr" ? 1000 - row().right : row().left).toBeCloseTo(16, 0);
    await rerender(<Floating items={items} placement="top-end" />);
    expect(row().top).toBeCloseTo(16, 0);
    await page.viewport(320, 480);
    expect([row().left, 320 - row().right].map(Math.round)).toEqual([16, 16]);
  });

function Account({ zIndex }: { zIndex?: number | undefined }) {
  return (
    <Modal
      title="Edit account"
      {...(zIndex ? { zIndex } : {})}
      renderTrigger={(trigger) => <button {...trigger}>Edit</button>}
    >
      <input aria-label="Name" data-autofocus />
      <ConfirmDialog
        title="Delete account?"
        confirmLabel="Delete"
        renderTrigger={(trigger) => <button {...trigger}>Delete account</button>}
        onConfirm={() => {}}
      >
        This cannot be undone.
      </ConfirmDialog>
    </Modal>
  );
}
async function edit() {
  await userEvent.click(button("Edit"));
  // The dialog takes focus from a timer, which must not run in the middle of a later step.
  await expect.element(page.getByLabelText("Name")).toHaveFocus();
  await userEvent.fill(page.getByLabelText("Name"), "Harbour");
}
const failed = (run = () => {}) => note("Not saved", { tone: "danger", action: { label: "Retry", run } });

for (const zIndex of [undefined, 2000])
  test(`a notice above a dialog with zIndex ${zIndex} can be used without closing it`, async () => {
    await viewport(700, 400);
    const retry = vi.fn();
    await render(
      <>
        <Floating />
        <Account zIndex={zIndex} />
      </>,
    );
    push(note("Earlier"));
    await edit();
    await userEvent.click(button("Delete account"));
    await expect.element(modal("Delete account?")).toBeVisible();
    push(failed(retry));
    await expect.element(button("Retry")).toBeVisible();
    expect(reachable(button("Retry").element())).toBe(true);
    await userEvent.click(button("Retry"));
    expect(retry).toHaveBeenCalledTimes(1);
    await userEvent.click(button("Dismiss Earlier"));
    await expect.poll(() => list().children.length).toBe(0);
    await expect.element(modal("Delete account?")).toBeVisible();
    await expect.element(button("Cancel")).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    await expect.element(modal()).toBeVisible();
    await expect.element(page.getByLabelText("Name")).toHaveValue("Harbour");
  });

const modality = () => Array.from(document.querySelectorAll("[aria-modal]"), (node) => node.getAttribute("aria-modal"));
test("F8 moves a keyboard reader from a dialog to the notices and back", async () => {
  await render(
    <>
      <Floating />
      <Account />
      <button>Behind</button>
    </>,
  );
  await edit();
  const name = page.getByLabelText("Name");
  // Without notices the key belongs to the application.
  await userEvent.keyboard("{F8}");
  await expect.element(name).toHaveFocus();
  push(note("Earlier"), failed());
  await expect.element(button("Retry")).toBeVisible();
  await userEvent.keyboard("{F8}");
  await expect.element(page.getByRole("list", { name: "Notifications" })).toHaveFocus();
  // Screen readers skip everything outside a modal dialog.
  await expect.poll(modality).toEqual(["false"]);
  expect(await commands.audit()).toEqual([]);
  await userEvent.keyboard("{F8}");
  await expect.element(name).toHaveFocus();
  await expect.poll(modality).toEqual(["true"]);
  await userEvent.keyboard("{F8}{Tab}");
  await expect.element(button("Dismiss Earlier")).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await expect.element(name).toHaveFocus();
  await expect.element(modal()).toBeVisible();
  // Leaving at either end also returns, not to the page behind the dialog.
  await userEvent.keyboard("{F8}{Shift>}{Tab}{/Shift}");
  await expect.element(name).toHaveFocus();
  await userEvent.keyboard("{F8}{Tab}{Tab}{Tab}{Tab}");
  await expect.element(name).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => modal().query()).toBeNull();
});

test("dismissing the last notice returns a keyboard reader to the dialog", async () => {
  await render(
    <>
      <Floating />
      <Account />
    </>,
  );
  await edit();
  push(note("One"), note("Two"));
  await expect.element(button("Dismiss Two")).toBeVisible();
  await userEvent.keyboard("{F8}{Tab}{Enter}");
  await expect.element(button("Dismiss Two")).toHaveFocus();
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByLabelText("Name")).toHaveFocus();
  await expect.poll(modality).toEqual(["true"]);
  expect(list().textContent).toBe("");
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => modal().query()).toBeNull();
});

for (const [from, keys] of [
  ["Dismiss Not saved", "{Enter>5/}"],
  ["Retry", "{Enter>5/}"],
  ["Retry", " "],
] as const)
  for (const place of ["dialog", "page"])
    test(`answering the last notice with ${from} and "${keys}" does not press the control in the ${place}`, async () => {
      const press = vi.fn();
      const run = vi.fn();
      const remove = <button onClick={press}>Delete</button>;
      await render(
        <>
          <Floating />
          {place === "page" ? (
            remove
          ) : (
            <Modal title="Edit account" defaultOpened>
              {remove}
            </Modal>
          )}
        </>,
      );
      await expect.element(button("Delete")).toBeVisible();
      (button("Delete").element() as HTMLElement).focus();
      push(failed(run));
      await expect.element(button("Retry")).toBeVisible();
      await userEvent.keyboard("{F8}");
      (button(from).element() as HTMLElement).focus();
      await userEvent.keyboard(keys);
      await expect.element(button("Delete")).toHaveFocus();
      expect(run).toHaveBeenCalledTimes(from === "Retry" ? 1 : 0);
      expect(press).not.toHaveBeenCalled();
      await userEvent.keyboard("{Enter}");
      expect(press).toHaveBeenCalledTimes(1);
    });

for (const placement of ["bottom-end", "top-end"] as const)
  test(`a double click on a ${placement} notice reaches nothing behind it`, async () => {
    await viewport(1000, 700);
    const change = vi.fn();
    const undo = vi.fn();
    await render(
      <>
        <Floating placement={placement} />
        <Modal title="Edit account" defaultOpened onOpenedChange={change}>
          <button data-autofocus>Save</button>
          <input aria-label="Name" />
        </Modal>
      </>,
    );
    push(note("One"));
    if (placement === "top-end") push(note("Two", { action: { label: "Undo", run: undo } }));
    await expect.element(button("Dismiss One")).toBeVisible();
    await userEvent.dblClick(button("Dismiss One"));
    await expect.element(button("Dismiss One")).not.toBeInTheDocument();
    await frames();
    expect(list().children).toHaveLength(placement === "top-end" ? 1 : 0);
    expect([change.mock.calls, undo.mock.calls]).toEqual([[], []]);
    // The next click is a new one.
    await userEvent.click(page.getByLabelText("Name"));
    await expect.element(page.getByLabelText("Name")).toHaveFocus();
  });

for (const appearance of ["light", "dark"] as const)
  for (const width of [375, 1000])
    test(`the list shows its whole focus ring over a ${appearance} dialog at ${width}px`, async () => {
      await viewport(width, 600);
      await render(
        <>
          <Floating />
          <Account />
        </>,
        { appearance },
      );
      await edit();
      push(note("Notes saved"));
      await expect.element(button("Dismiss Notes saved")).toBeVisible();
      await userEvent.keyboard("{F8}");
      const { outlineWidth, outlineOffset, outlineColor, boxShadow } = getComputedStyle(list());
      const { left, top, right, bottom } = box(list());
      expect(Math.min(left, top, width - right, 600 - bottom)).toBeGreaterThanOrEqual(0);
      expect(parseFloat(outlineWidth)).toBeGreaterThanOrEqual(2);
      // The ring lies inside the list, on a band of the raised surface that keeps it readable on any page.
      const inset = -parseFloat(outlineOffset);
      expect(inset).toBeGreaterThan(parseFloat(outlineWidth));
      expect(boxShadow).toContain("inset");
      expect(parseFloat(boxShadow.split("0px 0px 0px ")[1]!)).toBeGreaterThan(inset);
      const probe = document.body.appendChild(document.createElement("i"));
      onTestFinished(() => probe.remove());
      probe.style.color = outlineColor;
      probe.style.backgroundColor = boxShadow.match(/^(?:rgb|color|oklch)a?\([^)]*\)/)![0];
      expect(measure(probe).rest).toBeGreaterThanOrEqual(3);
    });

test("the page responds beside and between floating notices", async () => {
  await viewport(1000, 700);
  await render(
    <div id="page" style={{ height: 700 }}>
      <Floating />
    </div>,
  );
  push(note("One"), note("Two"));
  await expect.element(button("Dismiss Two")).toBeVisible();
  const [one, two] = Array.from(list().children, box);
  const hit = (x: number, y: number) => list().contains(document.elementFromPoint(x, y));
  expect(hit(one!.left + 40, (one!.bottom + two!.top) / 2)).toBe(false);
  expect(hit(one!.left - 8, one!.top + 10)).toBe(false);
  expect(hit(one!.left + 2, one!.top + 10)).toBe(true);
});

test("notices wait while a reader visits them with F8", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
  onTestFinished(() => void vi.useRealTimers());
  await render(
    <>
      <Floating />
      <button>Save</button>
    </>,
  );
  (button("Save").element() as HTMLElement).focus();
  push(note("Notes saved", { timeout: 1000 }));
  await expect.element(button("Dismiss Notes saved")).toBeVisible();
  await userEvent.keyboard("{F8}");
  await frames();
  vi.advanceTimersByTime(3000);
  await frames();
  expect(list().children).toHaveLength(1);
  await userEvent.keyboard("{F8}");
  await expect.element(button("Save")).toHaveFocus();
  await frames();
  vi.advanceTimersByTime(3000);
  await expect.poll(() => list().children.length).toBe(0);
  await expect.element(button("Save")).toHaveFocus();
});

test("a dialog that opens from a notice takes focus and stays modal", async () => {
  function Page() {
    const [open, show] = useState(false);
    return (
      <>
        <Floating />
        <button
          onClick={() =>
            push(
              failed(() => show(true)),
              note("Other"),
            )
          }
        >
          Save
        </button>
        <Modal title="Edit account" opened={open} onOpenedChange={show}>
          <input aria-label="Name" data-autofocus />
        </Modal>
      </>
    );
  }
  await render(<Page />);
  (button("Save").element() as HTMLElement).focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(button("Retry")).toBeVisible();
  await userEvent.keyboard("{F8}{Tab}{Enter}");
  await expect.element(page.getByLabelText("Name")).toHaveFocus();
  await expect.poll(modality).toEqual(["true"]);
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => modal().query()).toBeNull();
  await expect.element(button("Dismiss Other")).toHaveFocus();
});

for (const [how, last] of [
  ["key", true],
  ["click", true],
  ["key", false],
] as const)
  test(`closing a dialog that the last notice opened with a ${how} returns to the dialog below, queue ${last ? "last" : "first"}`, async () => {
    const queueItems = (show: (open: boolean) => void) => <Floating defaultItems={[failed(() => show(true))]} />;
    function Page() {
      const [open, show] = useState(false);
      return (
        <>
          {!last && queueItems(show)}
          <Modal title="Edit account" defaultOpened>
            <button data-autofocus>Inner</button>
          </Modal>
          <Modal title="Review" opened={open} onOpenedChange={show}>
            <button data-autofocus>Accept</button>
          </Modal>
          {last && queueItems(show)}
        </>
      );
    }
    await render(<Page />);
    await expect.element(button("Inner")).toHaveFocus();
    if (how === "click") await userEvent.click(button("Retry"));
    else await userEvent.keyboard("{F8}{Tab}{Enter>3/}");
    await expect.element(button("Accept")).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    await expect.element(modal("Review")).not.toBeInTheDocument();
    await expect.element(button("Inner")).toHaveFocus();
    expect(modality()).toEqual(["true"]);
  });

test("a floating queue takes over server markup without a mismatch", async () => {
  const { hydrate } = await serve(<Floating defaultItems={[note("Notes saved")]} />);
  const problems = await hydrate();
  await expect.element(button("Dismiss Notes saved")).toBeVisible();
  expect(problems()).toEqual([]);
});

test("long lists scroll with the wheel while a dialog locks the page", async () => {
  await viewport(320, 256);
  await render(
    <>
      <Floating />
      <Account />
    </>,
  );
  await edit();
  push(...Array.from({ length: 8 }, (_, i) => note("Reading " + i)));
  const last = button("Dismiss Reading 7");
  await expect.element(last).toBeVisible();
  // The newest notice shows first.
  await expect.poll(() => reachable(last.element())).toBe(true);
  expect(box(list()).top).toBeGreaterThanOrEqual(0);
  const first = button("Dismiss Reading 0");
  expect(reachable(first.element())).toBe(false);
  await expect.poll(() => getComputedStyle(list()).pointerEvents).toBe("auto");
  await userEvent.wheel(list(), { delta: { y: -2000 } });
  await expect.poll(() => reachable(first.element())).toBe(true);
  // Someone who reads the earlier ones is not moved. Browsers report a scroll in the next frame.
  await frames();
  push(note("Reading 8"));
  await expect.element(button("Dismiss Reading 8")).toBeInTheDocument();
  expect(reachable(first.element())).toBe(true);
  await userEvent.wheel(list(), { delta: { y: 2000 } });
  await expect.poll(() => reachable(button("Dismiss Reading 8").element())).toBe(true);
  // A finger scrolls it as well. The lock cancels the same movement on the page.
  const drag = (node: Element) => {
    const move = new Event("touchmove", { bubbles: true, cancelable: true });
    node.dispatchEvent(Object.assign(move, { touches: [{}], changedTouches: [{ clientX: 0, clientY: 90 }] }));
    return move.defaultPrevented;
  };
  expect([drag(last.element()), drag(button("Edit").element())]).toEqual([false, true]);
  await expect.element(modal()).toBeVisible();
});

test("using a notice keeps a popover open", async () => {
  await render(
    <>
      <Floating />
      <Popover defaultOpened>
        <Popover.Target>
          <button>Filters</button>
        </Popover.Target>
        <Popover.Dropdown>
          <input aria-label="City" />
        </Popover.Dropdown>
      </Popover>
    </>,
  );
  push(note("Notes saved"));
  await userEvent.click(button("Dismiss Notes saved"));
  await expect.poll(() => list().children.length).toBe(0);
  await expect.element(page.getByLabelText("City")).toBeVisible();
});
