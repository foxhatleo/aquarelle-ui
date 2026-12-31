import { beforeEach, expect, onTestFinished, test, vi } from "vitest";
import { commands, page, userEvent } from "vitest/browser";

import "../src/workspace/styles.css";
import { Button } from "../src/index.js";
import { CommandPalette, type CommandPaletteProps } from "../src/workspace/index.js";
import { applyMedia } from "./media.js";
import { render } from "./render.js";

vi.setConfig({ testTimeout: 20000 });
beforeEach(async () => {
  await page.viewport(1000, 800);
  await commands.parkPointer();
});
const list = [
  { id: "search", label: "Search stations", keywords: "find gauge" },
  { id: "settings", label: "Open settings" },
  { id: "print", label: "Print report" },
].map((command) => ({ ...command, run: () => {} }));
const palette = (props: Partial<CommandPaletteProps> = {}) => (
  <CommandPalette shortcut commands={list} {...(props as object)} />
);
const trigger = () => page.getByRole("button", { name: "Commands", exact: true });
const dialogs = () => document.querySelectorAll("[role=dialog]");
const options = () => Array.from(document.querySelectorAll("[role=option]"));
/** Press a key as a browser reports it for a layout, and tell whether the page claimed it. */
function press(init: KeyboardEventInit, target: Element = document.activeElement ?? document.body) {
  const event = new KeyboardEvent("keydown", { ctrlKey: true, bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event.defaultPrevented;
}

test("words find a command in any order", async () => {
  await render(palette({ defaultOpened: true }));
  const field = page.getByRole("combobox");
  for (const [term, found] of [
    ["stations search", ["Search stations"]],
    [" gauge  SEARCH ", ["Search stations"]],
    ["search settings", []],
    ["", ["Search stations", "Open settings", "Print report"]],
  ] as const) {
    await field.fill(term);
    await expect.poll(() => options().map((option) => option.textContent)).toEqual(found);
  }
});

test("the shortcut toggles the palette and never reaches the browser while it can open", async () => {
  const onClose = vi.fn();
  await render(palette({ onClose }));
  expect(press({ key: "k", code: "KeyK" })).toBe(true);
  await expect.poll(dialogs).toHaveLength(1);
  await expect.element(page.getByRole("combobox")).toHaveFocus();
  expect(press({ key: "k", code: "KeyK", repeat: true })).toBe(true);
  expect(onClose).not.toHaveBeenCalled();
  expect(press({ key: "k", code: "KeyK" })).toBe(true);
  await expect.poll(dialogs).toHaveLength(0);
  expect(onClose).toHaveBeenCalledTimes(1);
  // The keys are still held.
  expect(press({ key: "k", code: "KeyK", repeat: true }, document.body)).toBe(true);
  await expect.poll(dialogs).toHaveLength(0);
});

test("the shortcut follows the key on a layout without a Latin k", async () => {
  await render(palette());
  // Dvorak has T on that key.
  expect(press({ key: "t", code: "KeyK" })).toBe(false);
  expect(press({ key: "k", code: "KeyV", shiftKey: true })).toBe(false);
  expect(press({ key: "л", code: "KeyK", repeat: true })).toBe(true);
  expect(dialogs()).toHaveLength(0);
  expect(press({ key: "л", code: "KeyK" })).toBe(true);
  await expect.poll(dialogs).toHaveLength(1);
});

test("a field on the page keeps the shortcut for itself", async () => {
  await render(
    <>
      <input aria-label="Note" />
      {palette()}
    </>,
  );
  const note = page.getByRole("textbox", { name: "Note" }).element();
  expect(press({ key: "k", code: "KeyK" }, note)).toBe(false);
  expect(dialogs()).toHaveLength(0);
});

test("the button shows its shortcut without adding it to its name", async () => {
  const { rerender } = await render(palette());
  await expect.element(trigger()).toHaveAttribute("aria-keyshortcuts", "Meta+K Control+K");
  const apple = /Mac|iP(hone|ad)/.test(navigator.userAgent);
  expect(trigger().element().querySelector("kbd")).toHaveTextContent(apple ? "⌘K" : "Ctrl K");
  await rerender(palette({ renderTrigger: (props) => <Button {...props}>Find</Button> }));
  await expect
    .element(page.getByRole("button", { name: "Find" }))
    .toHaveAttribute("aria-keyshortcuts", "Meta+K Control+K");
  await rerender(palette({ shortcut: false }));
  await expect.element(trigger()).not.toHaveAttribute("aria-keyshortcuts");
  expect(trigger().element().querySelector("kbd")).toBeNull();
});

test("a phone does not show keys that it lacks", async () => {
  await render(palette());
  const button = trigger().element();
  const hint = button.querySelector("kbd")!;
  expect(hint.getClientRects()).toHaveLength(1);
  applyMedia(/hover: none/, ".aq-shortcut");
  expect(hint.getClientRects()).toHaveLength(0);
  // Without the hint its label is centered, as on other buttons.
  const text = document.createRange();
  text.selectNodeContents(button.querySelector(".mantine-Button-label")!);
  const [label, frame] = [text.getBoundingClientRect(), button.getBoundingClientRect()];
  expect(label.left - frame.left).toBeCloseTo(frame.right - label.right, 0);
});

test("only the option that Enter runs looks active", async () => {
  await render(palette({ defaultOpened: true }));
  await expect.poll(options).toHaveLength(3);
  const [first, hovered, other] = options() as [Element, Element, Element];
  await userEvent.hover(hovered);
  expect(hovered.matches(":hover")).toBe(true);
  expect(options().map((option) => option.getAttribute("aria-selected"))).toEqual(["true", "false", "false"]);
  const look = (option: Element) => {
    const { backgroundColor, textDecorationLine, color, outlineStyle } = getComputedStyle(option);
    return [backgroundColor, textDecorationLine, color, outlineStyle];
  };
  expect(look(hovered)).toEqual(look(other));
  expect(look(first)).not.toEqual(look(other));
});

test("a composition keeps the shortcut and Escape", async () => {
  const onClose = vi.fn();
  await render(palette({ defaultOpened: true, onClose }));
  await expect.element(page.getByRole("combobox")).toHaveFocus();
  for (const init of [{ isComposing: true }, { keyCode: 229 }]) {
    expect(press({ key: "Escape", ctrlKey: false, ...init })).toBe(false);
    expect(press({ key: "k", code: "KeyK", ...init })).toBe(false);
  }
  expect(press({ key: "Process", code: "KeyK" })).toBe(false);
  expect(onClose).not.toHaveBeenCalled();
});

test("reopening before exit finishes resets the local query once", async () => {
  await commands.motion("no-preference");
  onTestFinished(() => commands.motion("reduce"));
  const onQueryChange = vi.fn();
  const show = (opened: boolean) => palette({ opened, defaultQuery: "print", onQueryChange });
  const { rerender } = await render(show(true));
  const field = page.getByRole("combobox");
  await expect.element(field).toHaveFocus();
  await expect.element(field).toHaveValue("print");
  await rerender(show(false));
  await rerender(show(true));
  expect(field.element()).toHaveValue("");
  await field.fill("search");
  expect(onQueryChange.mock.calls).toEqual([[""], ["search"]]);
});

test("the shortcut respects an alert dialog and the effective editable state", async () => {
  await render(
    <>
      <div role="alertdialog" aria-label="Discard?">
        <button>Keep</button>
      </div>
      <div contentEditable suppressContentEditableWarning>
        <span>Notes</span>
        <button contentEditable={false}>Insert</button>
      </div>
      {palette()}
    </>,
  );
  const shortcut = { key: "k", code: "KeyK" };
  expect(press(shortcut, page.getByText("Keep").element())).toBe(false);
  expect(press(shortcut, page.getByText("Notes").element())).toBe(false);
  expect(press(shortcut, page.getByText("Insert").element())).toBe(true);
  await expect.element(page.getByRole("combobox")).toHaveFocus();
});

test("a rapid reopen returns focus to the new opener", async () => {
  await commands.motion("no-preference");
  onTestFinished(() => commands.motion("reduce"));
  const run = vi.fn(() => document.activeElement);
  const show = (opened: boolean) => (
    <>
      <button>First</button>
      <button>Second</button>
      {palette({ opened, commands: [{ id: "a", label: "A", run }] })}
    </>
  );
  const { rerender } = await render(show(false));
  const focus = (name: string) => (page.getByRole("button", { name }).element() as HTMLElement).focus();
  focus("First");
  await rerender(show(true));
  await expect.element(page.getByRole("combobox")).toHaveFocus();
  await rerender(show(false));
  focus("Second");
  await rerender(show(true));
  await expect.element(page.getByRole("combobox")).toHaveFocus();
  await userEvent.keyboard("{Enter}");
  expect(run).toHaveReturnedWith(page.getByRole("button", { name: "Second", includeHidden: true }).element());
});
