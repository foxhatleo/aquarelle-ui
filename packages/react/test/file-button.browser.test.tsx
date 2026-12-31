import { expect, test, vi } from "vitest";
import { commands, page, server, userEvent } from "vitest/browser";

import { ActionIcon, Button, FileButton, Modal } from "../src/index.js";
import { render } from "./render.js";

const input = () => document.querySelector<HTMLInputElement>('input[type="file"]')!;
function choose(...names: string[]) {
  const data = new DataTransfer();
  for (const name of names) data.items.add(new File(["data"], name, { type: "text/csv" }));
  input().files = data.files;
  input().dispatchEvent(new Event("change", { bubbles: true }));
}

test("the named button is a single keyboard stop and never submits the form", async () => {
  const submit = vi.fn();
  const pick = vi.fn();
  await render(
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <Button>Before</Button>
      <FileButton accept=".csv" renderTrigger={(props) => <Button {...props}>Import notes</Button>} onPick={pick} />
      <Button>After</Button>
    </form>,
  );
  expect(input().accept).toBe(".csv");
  const open = vi.fn((event: Event) => event.preventDefault());
  input().addEventListener("click", open);
  // WebKit uses Option-Tab to include buttons in keyboard navigation.
  const tab = server.browser === "webkit" ? "{Alt>}{Tab}{/Alt}" : "{Tab}";
  (page.getByRole("button", { name: "Before" }).element() as HTMLButtonElement).focus();
  await userEvent.keyboard(tab);
  const trigger = page.getByRole("button", { name: "Import notes" });
  await expect.element(trigger).toHaveFocus();
  await expect.element(trigger).toHaveAttribute("type", "button");
  await userEvent.keyboard("{Enter} ");
  expect(open).toHaveBeenCalledTimes(2);
  expect(submit).not.toHaveBeenCalled();
  expect(pick).not.toHaveBeenCalled();
  await userEvent.keyboard(tab);
  await expect.element(page.getByRole("button", { name: "After" })).toHaveFocus();
});

test("cancelling the hidden input stays inside the picker and preserves the modal", async () => {
  const pick = vi.fn();
  const cancel = vi.fn();
  await render(
    <Modal title="Import" defaultOpened>
      <FileButton
        renderTrigger={(props) => (
          <Button data-autofocus {...props}>
            Choose notes
          </Button>
        )}
        onPick={pick}
      />
    </Modal>,
  );
  const dialog = page.getByRole("dialog", { name: "Import" });
  const trigger = page.getByRole("button", { name: "Choose notes" });
  await expect.element(trigger).toHaveFocus();
  dialog.element().addEventListener("cancel", cancel);
  input().dispatchEvent(new Event("cancel", { bubbles: true }));
  choose();
  expect(pick).not.toHaveBeenCalled();
  expect(cancel).not.toHaveBeenCalled();
  await expect.element(dialog).toBeVisible();
  await expect.element(trigger).toHaveFocus();
});

test("the picker is clear before each callback, including a repeated file", async () => {
  const picks: { name: string; count: number }[] = [];
  await render(
    <FileButton
      renderTrigger={(props) => <Button {...props}>Import notes</Button>}
      onPick={(file) => picks.push({ name: file.name, count: input().files!.length })}
    />,
  );
  choose("east.csv");
  choose("east.csv");
  expect(picks).toEqual([
    { name: "east.csv", count: 0 },
    { name: "east.csv", count: 0 },
  ]);
});

test("a labelled icon accepts several files and ignores a late choice after disable", async () => {
  const pick = vi.fn();
  const show = (disabled: boolean) => (
    <FileButton
      multiple
      disabled={disabled}
      onPick={(files) => pick(files.map((file) => file.name))}
      renderTrigger={(props) => (
        <ActionIcon {...props} aria-label="添付">
          +
        </ActionIcon>
      )}
    />
  );
  const { rerender } = await render(show(false));
  const icon = page.getByRole("button", { name: "添付" });
  await expect.element(icon).toBeEnabled();
  expect(input().multiple).toBe(true);
  expect(await commands.audit()).toEqual([]);
  choose();
  choose("east.csv", "west.csv");
  expect(pick.mock.calls).toEqual([[["east.csv", "west.csv"]]]);
  expect(input().files).toHaveLength(0);
  await rerender(show(true));
  await expect.element(icon).toBeDisabled();
  expect(input().disabled).toBe(true);
  choose("late.csv");
  expect(pick).toHaveBeenCalledTimes(1);
  expect(input().files).toHaveLength(0);
});

test("a disabled fieldset also prevents a delayed selection from reaching the application", async () => {
  const pick = vi.fn();
  await render(
    <fieldset disabled>
      <legend>Field notes</legend>
      <FileButton renderTrigger={(props) => <Button {...props}>Import notes</Button>} onPick={pick} />
    </fieldset>,
  );
  await expect.element(page.getByRole("button", { name: "Import notes" })).toBeDisabled();
  choose("late.csv");
  expect(pick).not.toHaveBeenCalled();
  expect(input().files).toHaveLength(0);
});
