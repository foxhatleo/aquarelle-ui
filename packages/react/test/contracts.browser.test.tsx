import { expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { CodeBlock } from "../src/code/index.js";
import { ConfirmDialog } from "../src/feedback/index.js";
import { FormSection, SaveBar } from "../src/forms/index.js";
import { EmptyState } from "../src/patterns/empty-state.js";
import { useAquarelle } from "../src/provider/provider.js";
import { AppShell, type AppShellProps } from "../src/workspace/index.js";
import { parkPointer } from "./contrast.js";
import { render } from "./render.js";

import "../src/feedback/styles.css";
import "../src/workspace/styles.css";

test("a highlighted line follows the displayed line number", async () => {
  const { container } = await render(
    <CodeBlock source={"a\nb\nc\n"} lineNumbers startLine={10} highlightLines={[11]} />,
  );
  const lines = Array.from(container.querySelectorAll(".aq-line"));
  expect(lines.map((line) => line.hasAttribute("data-highlight"))).toEqual([false, true, false]);
});

test("a section description describes its group of fields", async () => {
  await render(
    <FormSection title="Sampling" description="Times use UTC.">
      <input aria-label="Station" />
    </FormSection>,
  );
  await expect.element(page.getByRole("group", { name: "Sampling" })).toHaveAccessibleDescription("Times use UTC.");
});

function Appearance() {
  const { appearance, setAppearance, resetAppearance } = useAquarelle();
  return (
    <>
      <button onClick={() => setAppearance("dark")}>{appearance}</button>
      <button onClick={resetAppearance}>Reset</button>
    </>
  );
}
const choice = page.getByRole("button").first();
const reset = page.getByRole("button", { name: "Reset" });
test("a controlled appearance waits for its owner", async () => {
  const change = vi.fn();
  const props = { appearance: "light", onAppearanceChange: change } as const;
  const { rerender } = await render(<Appearance />, props);
  await userEvent.click(choice);
  await userEvent.click(reset);
  expect(change.mock.calls).toEqual([["dark"], ["system"]]);
  await expect.element(choice).toHaveTextContent("light");
  await rerender(<Appearance />, { ...props, appearance: "dark" });
  await expect.element(choice).toHaveTextContent("dark");
  expect(document.documentElement).toHaveAttribute("data-mantine-color-scheme", "dark");
});

test("a default appearance only sets the starting point", async () => {
  onTestFinished(() => localStorage.clear());
  const { rerender } = await render(<Appearance />, { defaultAppearance: "dark" });
  await expect.element(choice).toHaveTextContent("dark");
  await rerender(<Appearance />, { defaultAppearance: "light" });
  await expect.element(choice).toHaveTextContent("dark");
  await userEvent.click(reset);
  await expect.element(choice).toHaveTextContent("light");
  await userEvent.click(choice);
  await expect.element(choice).toHaveTextContent("dark");
});

test("a controlled appearance without a handler says once why a change is ignored", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  onTestFinished(() => log.mockRestore());
  await render(<Appearance />, { appearance: "light" });
  await userEvent.click(choice);
  await userEvent.click(reset);
  await expect.element(choice).toHaveTextContent("light");
  expect(log.mock.calls).toEqual([[expect.stringContaining("onAppearanceChange")]]);
});

test("closing or unmounting a pending confirmation aborts its task", async () => {
  const signals: AbortSignal[] = [];
  const dialog = (opened: boolean) => (
    <ConfirmDialog
      opened={opened}
      onOpenedChange={() => {}}
      title="Archive the log?"
      confirmLabel="Archive"
      onConfirm={(signal) => {
        signals.push(signal);
        return new Promise(() => {});
      }}
    >
      The log becomes read-only.
    </ConfirmDialog>
  );
  const { rerender, unmount } = await render(dialog(true));
  await userEvent.click(page.getByRole("button", { name: "Archive" }));
  expect(signals.map((signal) => signal.aborted)).toEqual([false]);
  await rerender(dialog(false));
  expect(signals.map((signal) => signal.aborted)).toEqual([true]);
  await rerender(dialog(true));
  await userEvent.click(page.getByRole("button", { name: "Archive" }));
  expect(signals.map((signal) => signal.aborted)).toEqual([true, false]);
  await unmount();
  expect(signals.map((signal) => signal.aborted)).toEqual([true, true]);
});

test("a pending save keeps its focus and submits nothing", async () => {
  const submit = vi.fn((event: SubmitEvent) => event.preventDefault());
  const form = (pending: boolean) => (
    <form onSubmit={(event) => submit(event.nativeEvent as SubmitEvent)}>
      <SaveBar pending={pending} />
    </form>
  );
  const { rerender } = await render(form(false));
  const save = page.getByRole("button", { name: "Save changes" });
  // A click does not focus a button in WebKit.
  (save.element() as HTMLElement).focus();
  await userEvent.keyboard("{Enter}");
  expect(submit).toHaveBeenCalledTimes(1);
  await rerender(form(true));
  await expect.element(save).toHaveAttribute("aria-busy", "true");
  await expect.element(save).toHaveFocus();
  await userEvent.keyboard("{Enter}");
  expect(submit).toHaveBeenCalledTimes(1);
});

test("a dangerous confirmation shows its button in the danger colors", async () => {
  await parkPointer();
  await render(
    <ConfirmDialog defaultOpened tone="danger" title="Delete the log?" confirmLabel="Delete" onConfirm={() => {}}>
      This cannot be undone.
    </ConfirmDialog>,
  );
  const button = page.getByRole("button", { name: "Delete" });
  await expect.element(button).toBeVisible();
  const probe = document.body.appendChild(document.createElement("i"));
  onTestFinished(() => probe.remove());
  probe.style.cssText = "color: var(--aq-danger); background: var(--aq-danger-bg)";
  const expected = getComputedStyle(probe);
  const { color, backgroundColor } = getComputedStyle(button.element());
  expect({ color, backgroundColor }).toEqual({ color: expected.color, backgroundColor: expected.backgroundColor });
});

test("titles take markup and still name their region", async () => {
  const title = (
    <>
      Station <em>N4</em>
    </>
  );
  const { container } = await render(
    <>
      <EmptyState title={title} order={3}>
        No readings yet.
      </EmptyState>
      <FormSection title={title}>
        <input aria-label="Depth" />
      </FormSection>
      <ConfirmDialog defaultOpened title={title} confirmLabel="Archive" onConfirm={() => {}}>
        The log becomes read-only.
      </ConfirmDialog>
    </>,
  );
  await expect.element(page.getByRole("dialog", { name: "Station N4" })).toBeVisible();
  expect(container.querySelector("h3 em")).toHaveTextContent("N4");
  expect(container.querySelector("section")).toHaveAccessibleName("Station N4");
  expect(container.querySelector("fieldset")).toHaveAccessibleName("Station N4");
});

test("the workspace sidebar takes plain links or a function that can close it", async () => {
  const shell = (sidebar: AppShellProps["sidebar"]) => <AppShell sidebar={sidebar}>Records</AppShell>;
  await page.viewport(1024, 768);
  const { rerender } = await render(shell(<a href="#records">Records list</a>));
  await expect.element(page.getByRole("link", { name: "Records list" })).toBeInTheDocument();
  await rerender(shell((close) => <button onClick={close}>Close menu</button>));
  await expect.element(page.getByRole("button", { name: "Close menu" })).toBeInTheDocument();
});
