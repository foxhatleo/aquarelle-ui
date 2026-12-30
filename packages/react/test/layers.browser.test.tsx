import { useState, type ReactNode } from "react";
import { expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { ConfirmDialog, type ConfirmDialogProps } from "../src/feedback/index.js";
import { Drawer, Modal, Select } from "../src/index.js";
import { CommandPalette } from "../src/workspace/index.js";
import { render } from "./render.js";

const dialog = (name: string) => page.getByRole("dialog", { name });
const button = (name: string) => page.getByRole("button", { name, exact: true });
const names = () =>
  Array.from(document.querySelectorAll("[role=dialog]"))
    .filter((node) => node.checkVisibility({ opacityProperty: true }))
    .map((node) => document.getElementById(node.getAttribute("aria-labelledby") ?? "")?.textContent);

function Remove(props: Partial<ConfirmDialogProps>) {
  return (
    <ConfirmDialog
      title="Remove station?"
      confirmLabel="Remove"
      renderTrigger={(trigger) => <button {...trigger}>Remove station</button>}
      onConfirm={() => {}}
      {...(props as object)}
    >
      Its readings stay in the archive.
    </ConfirmDialog>
  );
}
function Editor({ children }: { children: ReactNode }) {
  return (
    <Drawer title="Edit station" renderTrigger={(trigger) => <button {...trigger}>Edit</button>}>
      <input aria-label="City" />
      {children}
    </Drawer>
  );
}
/** Hold the key long enough to repeat. Each repeat starts from the element that has focus by then. */
async function holdEscape() {
  await userEvent.keyboard("{Escape}");
  for (let i = 0; i < 3; i++) {
    await new Promise(requestAnimationFrame);
    const init = { key: "Escape", code: "Escape", repeat: true, bubbles: true, composed: true };
    (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent("keydown", init));
  }
}

test("Escape closes a confirmation and keeps the form behind it", async () => {
  await render(
    <Editor>
      <Remove />
    </Editor>,
  );
  await userEvent.click(button("Edit"));
  await userEvent.fill(page.getByLabelText("City"), "Porto");
  // Focus the opener as a keyboard reader would. WebKit does not focus a clicked button.
  (button("Remove station").element() as HTMLElement).focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(dialog("Remove station?")).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.poll(names).toEqual(["Edit station"]);
  await expect.element(page.getByLabelText("City")).toHaveValue("Porto");
  await expect.element(button("Remove station")).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await expect.poll(names).toEqual([]);
});

test("Escape never closes or cancels a pending confirmation", async () => {
  const signals: AbortSignal[] = [];
  let finish = () => {};
  await render(
    <Editor>
      <Remove
        onConfirm={(signal) => {
          signals.push(signal);
          return new Promise<void>((done) => (finish = done));
        }}
      />
    </Editor>,
  );
  await userEvent.click(button("Edit"));
  await userEvent.click(button("Remove station"));
  await userEvent.click(button("Remove"));
  await expect.poll(() => signals.length).toBe(1);
  await userEvent.keyboard("{Escape}");
  await holdEscape();
  expect(names()).toEqual(["Edit station", "Remove station?"]);
  expect(signals[0]!.aborted).toBe(false);
  finish();
  await expect.poll(names).toEqual(["Edit station"]);
  expect(signals[0]!.aborted).toBe(false);
});

test("holding Escape closes a single level", async () => {
  await render(
    <Editor>
      <Modal title="Station photo" renderTrigger={(trigger) => <button {...trigger}>Photo</button>}>
        Harbour
      </Modal>
    </Editor>,
  );
  await userEvent.click(button("Edit"));
  await userEvent.click(button("Photo"));
  await expect.poll(names).toEqual(["Edit station", "Station photo"]);
  await holdEscape();
  await expect.poll(names).toEqual(["Edit station"]);
});

function Siblings({ first }: { first: "parent" | "child" }) {
  const [parent, setParent] = useState(false);
  const [child, setChild] = useState(false);
  const panels = [
    <Modal key="parent" title="Overview" opened={parent} onOpenedChange={setParent}>
      <button onClick={() => setChild(true)}>Open details</button>
    </Modal>,
    <Modal key="child" title="Details" opened={child} onOpenedChange={setChild}>
      16 observations
    </Modal>,
  ];
  return (
    <>
      <button onClick={() => setParent(true)}>Open overview</button>
      {first === "parent" ? panels : panels.toReversed()}
    </>
  );
}
for (const first of ["parent", "child"] as const)
  test(`Escape follows the opening order when the ${first} comes first in the markup`, async () => {
    await render(<Siblings first={first} />);
    await userEvent.click(button("Open overview"));
    await userEvent.click(button("Open details"));
    await expect.element(dialog("Details")).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await expect.poll(names).toEqual(["Overview"]);
    await userEvent.keyboard("{Escape}");
    await expect.poll(names).toEqual([]);
  });

test("dialogs that start open together close from the inside out", async () => {
  await render(
    <Drawer title="Outer" defaultOpened>
      <Modal title="Middle" defaultOpened>
        <Modal title="Inner" defaultOpened>
          Three levels
        </Modal>
      </Modal>
    </Drawer>,
  );
  await expect.element(dialog("Inner")).toBeVisible();
  for (const left of [["Outer", "Middle"], ["Outer"], []]) {
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => names().toSorted()).toEqual(left.toSorted());
  }
});

test("Escape in a nested command palette keeps the dialog", async () => {
  await render(
    <Modal title="Workspace" defaultOpened>
      <CommandPalette commands={[{ id: "export", label: "Export", run: () => {} }]} />
    </Modal>,
  );
  await userEvent.click(button("Commands"));
  await expect.element(page.getByRole("combobox", { name: "Find a command" })).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await expect.poll(names).toEqual(["Workspace"]);
});

test("a stack member yields one level at a time inside another dialog", async () => {
  await render(
    <Drawer title="Outer" defaultOpened>
      <Modal.Stack>
        <Modal stackId="one" title="One" renderTrigger={(trigger) => <button {...trigger}>Open one</button>}>
          <Modal stackId="two" title="Two" renderTrigger={(trigger) => <button {...trigger}>Open two</button>}>
            <Remove />
          </Modal>
        </Modal>
      </Modal.Stack>
    </Drawer>,
  );
  await userEvent.click(button("Open one"));
  await userEvent.click(button("Open two"));
  await userEvent.click(button("Remove station"));
  await expect.element(dialog("Remove station?")).toBeVisible();
  await holdEscape();
  await expect.poll(names).toEqual(["Outer", "Two"]);
  await holdEscape();
  await expect.poll(names).toEqual(["Outer", "One"]);
  await userEvent.keyboard("{Escape}");
  await expect.poll(names).toEqual(["Outer"]);
});

test("a dialog that refuses Escape also protects the dialog below it", async () => {
  await render(
    <Drawer title="Outer" defaultOpened>
      <Modal title="Required" defaultOpened closeOnEscape={false}>
        Choose a station first.
      </Modal>
    </Drawer>,
  );
  await expect.element(dialog("Required")).toBeVisible();
  await userEvent.keyboard("{Escape}");
  expect(names()).toEqual(["Outer", "Required"]);
});

test("an open list closes before its dialog, and typing a composed character closes neither", async () => {
  const close = vi.fn();
  await render(
    <Modal title="Filters" defaultOpened onClose={close}>
      <Select label="Region" data={["North", "South"]} />
    </Modal>,
  );
  const field = page.getByRole("combobox", { name: "Region" });
  await userEvent.click(field);
  await expect.element(page.getByRole("option", { name: "North" })).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => page.getByRole("option", { name: "North" }).query()).toBeNull();
  expect(names()).toEqual(["Filters"]);
  for (const init of [{ isComposing: true }, { keyCode: 229 }])
    field.element().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, ...init }));
  expect(close).not.toHaveBeenCalled();
  await userEvent.keyboard("{Escape}");
  await expect.poll(names).toEqual([]);
  expect(close).toHaveBeenCalledTimes(1);
});

test("removing every dialog leaves no Escape listener behind", async () => {
  const add = vi.spyOn(window, "addEventListener");
  const remove = vi.spyOn(window, "removeEventListener");
  onTestFinished(() => void vi.restoreAllMocks());
  const { unmount } = await render(
    <Editor>
      <Remove />
    </Editor>,
  );
  await userEvent.click(button("Edit"));
  await unmount();
  const count = (spy: typeof add | typeof remove) => spy.mock.calls.filter(([type]) => type === "keydown").length;
  expect(count(remove)).toBe(count(add));
});
