import { useLayoutEffect, useRef, useState } from "react";
import { beforeEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import "../src/workspace/styles.css";
import { Button, Modal } from "../src/index.js";
import { CommandPalette, type Command, type CommandPaletteProps } from "../src/workspace/index.js";
import { render } from "./render.js";

// Firefox moves a real pointer slowly on a busy machine.
vi.setConfig({ testTimeout: 20000 });
beforeEach(() => page.viewport(1000, 800));
const commands: Command[] = [{ id: "none", label: "Mark as read", run: () => {} }];
const trigger = () => page.getByRole("button", { name: "Commands", exact: true });
const field = () => page.getByRole("combobox");
const dialog = (name: string) => page.getByRole("dialog", { name });
const heading = () => page.getByRole("heading", { name: "Readings" });
/** Longer than the 10ms after which Mantine returns focus. */
const later = () => new Promise((done) => setTimeout(done, 100));

function Station(props: Partial<CommandPaletteProps>) {
  const [settings, show] = useState(false);
  const [open, view] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    if (open) title.current?.focus();
  }, [open]);
  return (
    <>
      <CommandPalette
        {...(props as object)}
        commands={[
          { id: "settings", label: "Open settings", run: () => show(true) },
          { id: "readings", label: "Show readings", run: () => view(true) },
          ...commands,
        ]}
      />
      {open && (
        <h2 ref={title} tabIndex={-1}>
          Readings
        </h2>
      )}
      <Modal title="Settings" opened={settings} onOpenedChange={show}>
        <Button>Reset</Button>
      </Modal>
    </>
  );
}
async function run(name: string) {
  await userEvent.click(trigger());
  await field().fill(name);
  await userEvent.keyboard("{Enter}");
}

test("a dialog that a command opened returns focus to the palette button", async () => {
  await render(<Station />);
  await run("Open settings");
  await expect.element(dialog("Settings")).toBeVisible();
  await expect.element(dialog("Commands")).not.toBeInTheDocument();
  await userEvent.keyboard("{Escape}");
  await expect.element(dialog("Settings")).not.toBeInTheDocument();
  await expect.element(trigger()).toHaveFocus();
});

test("focus stays where a command moves it", async () => {
  await render(<Station />);
  await run("Show readings");
  await expect.element(heading()).toHaveFocus();
  await later();
  await expect.element(heading()).toHaveFocus();
});

test("a clicked command keeps its focus as well", async () => {
  await render(<Station />);
  await userEvent.click(trigger());
  await userEvent.click(page.getByRole("option", { name: "Show readings" }));
  await expect.element(heading()).toHaveFocus();
  await later();
  await expect.element(heading()).toHaveFocus();
});

test("a command that moves no focus leaves it on the palette button, and so does Escape afterwards", async () => {
  await render(<Station />);
  await run("Mark as read");
  await expect.element(dialog("Commands")).not.toBeInTheDocument();
  await expect.element(trigger()).toHaveFocus();
  await userEvent.click(trigger());
  await expect.element(field()).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await expect.element(dialog("Commands")).not.toBeInTheDocument();
  await expect.element(trigger()).toHaveFocus();
});

test("the repeats of a held Enter do not press the palette button", async () => {
  await render(<Station />);
  await userEvent.click(trigger());
  await field().fill("Mark");
  /** Hold the key as a browser reports it, and tell whether the page claimed it. */
  const enter = (repeat: boolean) => {
    const event = new KeyboardEvent("keydown", { key: "Enter", repeat, bubbles: true, cancelable: true });
    document.activeElement!.dispatchEvent(event);
    return event.defaultPrevented;
  };
  enter(false);
  await expect.element(trigger()).toHaveFocus();
  expect(enter(true)).toBe(true);
  expect(enter(false)).toBe(false);
});

test("a dialog opened after the shortcut returns focus to where the reader was", async () => {
  await render(
    <>
      <button>Save</button>
      <Station shortcut />
    </>,
  );
  const save = page.getByRole("button", { name: "Save" });
  (save.element() as HTMLElement).focus();
  await userEvent.keyboard("{Control>}k{/Control}");
  await field().fill("Open settings");
  await userEvent.keyboard("{Enter}");
  await expect.element(dialog("Settings")).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.element(dialog("Settings")).not.toBeInTheDocument();
  await expect.element(save).toHaveFocus();
});

test("an owner that keeps the palette open still gets focus back from Escape", async () => {
  function Owner() {
    const [opened, set] = useState(false);
    const refused = useRef(false);
    return (
      <Station
        opened={opened}
        onOpenedChange={(next) => {
          if (next || refused.current) set(next);
          else refused.current = true;
        }}
      />
    );
  }
  await render(<Owner />);
  await userEvent.click(trigger());
  await field().fill("Mark");
  // The owner refuses the first close.
  (page.getByRole("option").element() as HTMLElement).click();
  await expect.element(dialog("Commands")).toBeVisible();
  await userEvent.click(field());
  await userEvent.keyboard("{Escape}");
  await expect.element(dialog("Commands")).not.toBeInTheDocument();
  await expect.element(trigger()).toHaveFocus();
});

for (const unavailable of ["disabled", "removed"]) {
  test("a command leaves the closing field when the opener was " + unavailable, async () => {
    const runCommand = vi.fn(() => document.activeElement);
    const show = (ready: boolean) => (
      <>
        {(ready || unavailable !== "removed") && <button disabled={!ready}>Save</button>}
        <CommandPalette shortcut commands={[{ id: "view", label: "Open readings", run: runCommand }]} />
      </>
    );
    const { rerender } = await render(show(true));
    (page.getByRole("button", { name: "Save" }).element() as HTMLElement).focus();
    await userEvent.keyboard("{Control>}k{/Control}");
    await expect.element(field()).toHaveFocus();
    await rerender(show(false));
    await userEvent.keyboard("{Enter}");
    expect(runCommand).toHaveReturnedWith(document.body);
  });
}
