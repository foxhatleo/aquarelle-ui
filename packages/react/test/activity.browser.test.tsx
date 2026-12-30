import type { ReactNode } from "react";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import { Chat, Composer, type ChatStatus, type ChatStream } from "../src/chat/index.js";
import { ConfirmDialog } from "../src/feedback/index.js";
import { UploadQueue } from "../src/forms/index.js";
import { Tabs } from "../src/index.js";
import { render } from "./render.js";

// Inactive panels stay mounted in a hidden React Activity, which runs effect cleanups but keeps state.
function Panels({ children }: { children: ReactNode }) {
  return (
    <Tabs defaultValue="work">
      <Tabs.List>
        <Tabs.Tab value="work">Work</Tabs.Tab>
        <Tabs.Tab value="notes">Notes</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="work">{children}</Tabs.Panel>
      <Tabs.Panel value="notes">Notes panel</Tabs.Panel>
    </Tabs>
  );
}
const open = (name: string) => userEvent.click(page.getByRole("tab", { name }));

interface Transfer {
  name: string;
  signal: AbortSignal;
  report: (percent: number) => void;
  finish: () => void;
}
function transfers() {
  const list: Transfer[] = [];
  const upload = (file: File, { signal, report }: { signal: AbortSignal; report: (percent: number) => void }) =>
    new Promise<void>((finish) => list.push({ name: file.name, signal, report, finish }));
  return { list, upload };
}
const files = [new File(["a"], "a.txt"), new File(["b"], "b.txt")];

test("uploads continue while a tab hides their queue", async () => {
  const { list, upload } = transfers();
  await render(
    <Panels>
      <UploadQueue label="Photos" upload={upload} />
    </Panels>,
  );
  await userEvent.upload(page.getByLabelText("Add files"), files);
  await expect.poll(() => list.length).toBe(2);
  await open("Notes");
  await expect.element(page.getByText("Notes panel")).toBeVisible();
  list[0]!.report(40);
  list[1]!.finish();
  await open("Work");
  await expect.element(page.getByRole("progressbar", { name: /a\.txt/ })).toHaveAttribute("aria-valuenow", "40");
  await expect.element(page.getByText("Complete")).toBeVisible();
  expect(list.map(({ signal }) => signal.aborted)).toEqual([false, false]);
});

test("removing a queue cancels its uploads, even from a hidden tab", async () => {
  for (const hidden of [false, true]) {
    const { list, upload } = transfers();
    const { unmount } = await render(
      <Panels>
        <UploadQueue label="Photos" upload={upload} />
      </Panels>,
    );
    await userEvent.upload(page.getByLabelText("Add files"), files);
    if (hidden) await open("Notes");
    await unmount();
    await expect.poll(() => list.map(({ signal }) => signal.aborted)).toEqual([true, true]);
  }
});

test("a reply continues while a tab hides the conversation", async () => {
  let resume = () => {};
  const signals: AbortSignal[] = [];
  const stream: ChatStream = async function* ({ signal }) {
    signals.push(signal);
    yield "First half, ";
    await new Promise<void>((done) => (resume = done));
    yield "second half.";
  };
  const { unmount } = await render(
    <Panels>
      <Chat stream={stream} />
    </Panels>,
  );
  await userEvent.fill(page.getByRole("textbox"), "Summarize");
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByText("First half,")).toBeVisible();
  await open("Notes");
  resume();
  await open("Work");
  await expect.element(page.getByText("First half, second half.")).toBeVisible();
  expect(signals.map((signal) => signal.aborted)).toEqual([false]);
  await userEvent.fill(page.getByRole("textbox"), "Again");
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => signals.length).toBe(2);
  await unmount();
  await expect.poll(() => signals[1]!.aborted).toBe(true);
});

/** Sends one message whose host answers when the test says so. */
async function ask(status: ChatStatus) {
  const answers: ((accepted: boolean) => void)[] = [];
  await render(
    <Panels>
      <Composer
        status={status}
        onSend={() => new Promise<boolean>((done) => answers.push(done))}
        onStop={() => {}}
        onRetry={() => {}}
      />
    </Panels>,
  );
  await userEvent.fill(page.getByRole("textbox"), "Two");
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByRole("status")).toHaveTextContent("Sending…");
  return answers[0]!;
}
const away = async () => {
  await open("Notes");
  await expect.element(page.getByText("Notes panel")).toBeVisible();
};

for (const status of ["idle", "complete", "stopped"] as const)
  test(`a refused message still says so after its tab was hidden, when the last reply was ${status}`, async () => {
    const answer = await ask(status);
    await away();
    answer(false);
    for (const visit of ["first", "second"]) {
      await open("Work");
      await expect.element(page.getByRole("textbox"), { message: visit }).toHaveValue("Two");
      await expect.element(page.getByRole("status"), { message: visit }).toHaveTextContent("Reply failed. Try again.");
      await away();
    }
    await open("Work");
    await userEvent.type(page.getByRole("textbox"), "!");
    await expect.element(page.getByRole("status")).not.toHaveTextContent("Reply failed. Try again.");
  });

for (const status of ["idle", "complete", "stopped"] as const)
  test(`a message that waits for its host still waits after its tab was hidden (${status})`, async () => {
    const answer = await ask(status);
    await away();
    await open("Work");
    await expect.element(page.getByRole("status")).toHaveTextContent("Sending…");
    answer(true);
    await expect.element(page.getByRole("textbox")).toHaveValue("");
  });

test("a hidden confirmation keeps its task until it is closed or removed", async () => {
  const signals: AbortSignal[] = [];
  let finish = () => {};
  await render(
    <Panels>
      <ConfirmDialog
        title="Archive the log?"
        confirmLabel="Archive"
        renderTrigger={(props) => <button {...props}>Archive log</button>}
        onConfirm={(signal) => {
          signals.push(signal);
          return new Promise((done) => (finish = done));
        }}
      >
        The log becomes read-only.
      </ConfirmDialog>
    </Panels>,
  );
  await userEvent.click(page.getByRole("button", { name: "Archive log" }));
  await userEvent.click(page.getByRole("button", { name: "Archive", exact: true }));
  // The dialog covers the tabs, so change the tab the way an application would.
  const tab = (name: string) =>
    Array.from(document.querySelectorAll<HTMLElement>("[role=tab]"))
      .find((el) => el.textContent === name)!
      .click();
  tab("Notes");
  await expect.element(page.getByText("Notes panel")).toBeVisible();
  expect(signals.map((signal) => signal.aborted)).toEqual([false]);
  finish();
  tab("Work");
  await expect.element(page.getByRole("button", { name: "Archive log" })).toHaveAttribute("aria-expanded", "false");
  expect(signals.map((signal) => signal.aborted)).toEqual([false]);
});
