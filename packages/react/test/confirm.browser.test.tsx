import { expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { ConfirmDialog, type ConfirmDialogProps } from "../src/feedback/index.js";
import { render } from "./render.js";

const dialog = () => page.getByRole("dialog", { name: "Delete station?" });
const button = (name: string) => page.getByRole("button", { name, exact: true });
const alert = () => page.getByRole("alert");
function Delete(props: Partial<ConfirmDialogProps>) {
  return (
    <ConfirmDialog
      title="Delete station?"
      confirmLabel="Delete"
      renderTrigger={(trigger) => <button {...trigger}>Delete station</button>}
      onConfirm={() => {}}
      {...(props as object)}
    >
      Its readings stay in the archive.
    </ConfirmDialog>
  );
}
async function confirm() {
  await userEvent.click(button("Delete station"));
  await expect.element(button("Cancel")).toHaveFocus();
  await userEvent.click(button("Delete"));
}
function watchConsole() {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  onTestFinished(() => log.mockRestore());
  return log;
}
const reason = new Error("Station has 3 linked records");
const refuse = () => Promise.reject(reason);

test("a rejection reaches the callback and can explain itself", async () => {
  const log = watchConsole();
  const onError = vi.fn();
  const explain = (error: unknown) => <strong>{(error as Error).message}</strong>;
  await render(<Delete onConfirm={refuse} onError={onError} errorMessage={explain} />);
  await confirm();
  await expect.element(alert()).toHaveTextContent("Station has 3 linked records");
  expect(onError.mock.calls).toEqual([[reason]]);
  expect(log).not.toHaveBeenCalled();
});

test("a rejection nobody handles is logged and shown without guessing what failed", async () => {
  const log = watchConsole();
  await render(<Delete onConfirm={refuse} />);
  await confirm();
  await expect.element(alert()).toHaveTextContent("This didn't finish. Try again or cancel.");
  expect(log.mock.calls).toEqual([[reason]]);
});

test("a task that was cancelled reports nothing", async () => {
  const log = watchConsole();
  const onError = vi.fn();
  let fail = () => {};
  const onConfirm = () => new Promise<void>((_, reject) => (fail = () => reject(reason)));
  const props = { onConfirm, onError, renderTrigger: undefined } as object;
  const { rerender } = await render(<Delete {...props} opened />);
  await userEvent.click(button("Delete"));
  await expect.element(button("Close")).toBeDisabled();
  await rerender(<Delete {...props} opened={false} />);
  fail();
  await expect.poll(() => dialog().query()).toBeNull();
  expect(onError).not.toHaveBeenCalled();
  expect(log).not.toHaveBeenCalled();
});

const leave = {
  Escape: () => userEvent.keyboard("{Escape}"),
  "the close button": () => (button("Close").query() as HTMLElement | null)?.click(),
  "the backdrop": () => document.querySelector<HTMLElement>(".mantine-Modal-overlay")!.click(),
};
for (const [way, act] of Object.entries(leave))
  test(`${way} hides a slow confirmation without cancelling it, but not a pending one`, async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    onTestFinished(() => void vi.useRealTimers());
    const signals: AbortSignal[] = [];
    const onConfirm = (signal: AbortSignal) => {
      signals.push(signal);
      return new Promise<void>(() => {});
    };
    await render(<Delete onConfirm={onConfirm} />);
    await userEvent.click(button("Delete station"));
    await expect.element(dialog()).toBeVisible();
    await userEvent.click(button("Delete"));
    await expect.element(button("Delete")).toHaveAttribute("aria-busy", "true");
    await act();
    expect(dialog().query()).not.toBeNull();
    vi.advanceTimersByTime(5000);
    await expect.element(button("Hide dialog")).toBeVisible();
    await act();
    await vi.waitFor(() => {
      vi.advanceTimersByTime(300);
      expect(dialog().query()).toBeNull();
    });
    expect(signals.map(({ aborted }) => aborted)).toEqual([false]);
    await userEvent.click(button("Delete station"));
    await expect.element(button("Hide dialog")).toBeVisible();
    expect(signals).toHaveLength(1);
  });
