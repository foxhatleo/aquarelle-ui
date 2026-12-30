import "../src/styles/styles.css";
import "../src/chat/styles.css";
import { useState } from "react";
import { expect, test, vi } from "vitest";
import { commands, page, userEvent } from "vitest/browser";

import {
  Chat,
  Composer,
  type ChatAttachment,
  type ChatStatus,
  type ChatStream,
  type ComposerProps,
} from "../src/chat/index.js";
import { render } from "./render.js";

const field = page.getByRole("textbox");
const send = page.getByRole("button", { name: "Send" });
const retry = page.getByRole("button", { name: "Retry" });
const files = page.getByRole("list", { name: "Attached files" });
const questions = page.getByRole("article", { name: "You" });
const quiet = () => {};
const log: ChatAttachment = { type: "file", id: "log", name: "tide-log.csv" };
const photo: ChatAttachment = { type: "file", id: "photo", name: "pier.png" };
type Send = ComposerProps["onSend"];
const host = { status: "idle", onStop: quiet, onRetry: quiet } as const;

test("each file is listed and can be removed, which leaves focus in the field", async () => {
  const change = vi.fn<(files: readonly ChatAttachment[]) => void>();
  await render(
    <Composer {...host} onSend={() => true} defaultAttachments={[log, photo]} onAttachmentsChange={change} />,
  );
  await expect.element(files.getByRole("listitem")).toHaveLength(2);
  expect(await commands.audit()).toEqual([]);
  const remove = page.getByRole("button", { name: "Remove tide-log.csv" });
  const size = remove.element().getBoundingClientRect();
  expect(Math.min(size.width, size.height)).toBeGreaterThanOrEqual(24);
  await userEvent.click(remove);
  expect(change.mock.calls).toEqual([[[photo]]]);
  await expect.element(files).toHaveTextContent("pier.png");
  await expect.element(files).not.toHaveTextContent("tide-log.csv");
  await expect.element(field).toHaveFocus();
});

test("the words around the files can be translated", async () => {
  const labels = { attachments: "Dateien", removeFile: (name: string) => `${name} entfernen` };
  await render(<Composer {...host} onSend={() => true} defaultAttachments={[log]} labels={labels} />);
  await expect.element(page.getByRole("list", { name: "Dateien" })).toBeVisible();
  await expect.element(page.getByRole("button", { name: "tide-log.csv entfernen" })).toBeVisible();
});

test("the host gets only the arguments that have content", async () => {
  const onSend = vi.fn<Send>(() => true);
  const { rerender } = await render(<Composer {...host} onSend={onSend} attachments={[]} defaultDraft="Compare" />);
  await userEvent.click(send);
  await expect.poll(() => onSend.mock.calls).toEqual([["Compare"]]);
  await rerender(<Composer {...host} onSend={onSend} attachments={[log]} />);
  await expect.element(field).toHaveValue("");
  await expect.element(send).toHaveAttribute("aria-disabled", "false");
  await userEvent.click(send);
  await expect.poll(() => onSend.mock.lastCall).toEqual(["", undefined, [log]]);
  await rerender(<Composer {...host} onSend={onSend} attachments={[log]} settings={{ effort: "High" }} />);
  await userEvent.click(send);
  await expect.poll(() => onSend.mock.lastCall).toEqual(["", { effort: "High" }, [log]]);
});

/** Fails until `online`, then waits for the reader to stop it. */
let online = false;
const stream: ChatStream = async function* ({ signal, attachments }) {
  if (!online) throw new Error("offline");
  await new Promise<void>((resolve) => signal.addEventListener("abort", () => resolve()));
  yield String(attachments?.length);
};
/** An application that owns the files, as one with uploads does. */
function Owner({ clear = false, status }: { clear?: boolean; status?: ChatStatus }) {
  const [own, setOwn] = useState<readonly ChatAttachment[]>([log]);
  const [current, setCurrent] = useState(status);
  const shared = {
    attachments: own,
    onAttachmentsChange: setOwn,
    controls: <button onClick={() => setOwn((before) => [...before, photo])}>Add photo</button>,
  };
  if (!current) return <Chat {...shared} stream={stream} onError={quiet} />;
  return (
    <Composer
      {...shared}
      status={current}
      onStop={quiet}
      onRetry={quiet}
      onSend={() => {
        if (clear) setOwn([]);
        setCurrent("sending");
        queueMicrotask(() => setCurrent("failed"));
        return true;
      }}
    />
  );
}
async function ask(text = "Compare") {
  await userEvent.fill(field, text);
  await userEvent.keyboard("{Enter}");
}
const listed = (scope: Pick<typeof page, "getByText">, ...names: string[]) =>
  Promise.all(names.map((name) => expect.element(scope.getByText(name)).toBeVisible()));

test("a failed question returns with its file, and Enter repeats the same turn", async () => {
  online = false;
  await render(<Owner />);
  await ask();
  await expect.element(retry).toBeVisible();
  await expect.element(field).toHaveValue("Compare");
  await listed(files, "tide-log.csv");
  await userEvent.click(field);
  online = true;
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByRole("button", { name: "Stop" })).toBeVisible();
  await expect.element(questions).toHaveLength(1);
  await listed(questions, "tide-log.csv");
  // Text and files leave together.
  await expect.element(field).toHaveValue("");
  await expect.element(files).not.toBeInTheDocument();
  await userEvent.click(page.getByRole("button", { name: "Stop" }));
  await expect.element(field).toHaveValue("Compare");
  await listed(files, "tide-log.csv");
});

test("a question that is only a file returns to the composer too", async () => {
  online = false;
  await render(<Chat stream={stream} onError={quiet} defaultAttachments={[log]} />);
  await userEvent.click(send);
  await expect.element(retry).toBeVisible();
  await listed(files, "tide-log.csv");
  online = true;
  await userEvent.click(retry);
  await expect.element(files).not.toBeInTheDocument();
  await expect.element(questions).toHaveLength(1);
});

test("a file added after sending keeps the old question out of the composer", async () => {
  online = true;
  await render(<Owner />);
  await ask();
  await expect.element(files).not.toBeInTheDocument();
  await userEvent.click(page.getByRole("button", { name: "Add photo" }));
  await userEvent.click(page.getByRole("button", { name: "Stop" }));
  await expect.element(retry).toBeVisible();
  await expect.element(field).toHaveValue("");
  await expect.element(files.getByRole("listitem")).toHaveLength(1);
  await listed(files, "pier.png");
});

test("a file added after a failure is sent with a new question", async () => {
  online = false;
  await render(<Owner />);
  await ask();
  await expect.element(field).toHaveValue("Compare");
  await userEvent.click(page.getByRole("button", { name: "Add photo" }));
  await userEvent.click(send);
  await expect.element(questions).toHaveLength(2);
  await listed(questions.nth(1), "tide-log.csv", "pier.png");
});

test("files return even if the application cleared its own list on sending", async () => {
  await render(<Owner clear status="idle" />);
  await ask();
  await expect.element(page.getByRole("status")).toHaveTextContent("Reply failed. Try again.");
  await expect.element(field).toHaveValue("Compare");
  await listed(files, "tide-log.csv");
});

test("a file cannot be removed from a question that waits for the host", async () => {
  await render(<Composer {...host} onSend={() => new Promise<boolean>(() => {})} defaultAttachments={[log]} />);
  await userEvent.click(send);
  await expect.element(page.getByText("Sending…")).toBeVisible();
  await expect.element(page.getByRole("button", { name: "Remove tide-log.csv" })).toBeDisabled();
});

test.for(["ltr", "rtl"] as const)("files take a row above the text in a narrow panel (%s)", async (direction) => {
  const long: ChatAttachment = { type: "file", id: "long", name: "north-jetty-observations-".repeat(4) + ".csv" };
  await render(
    <div style={{ inlineSize: 288 }}>
      <Composer {...host} onSend={() => true} defaultAttachments={[log, long]} />
    </div>,
    { direction },
  );
  const prompt = document.querySelector(".aq-prompt")!;
  expect(prompt.scrollWidth).toBeLessThanOrEqual(prompt.clientWidth);
  const [list, text, button] = [files, field, send].map((part) => part.element().getBoundingClientRect());
  expect(list!.bottom).toBeLessThanOrEqual(text!.top);
  // The button stays beside the text.
  expect(button!.top).toBeLessThan(text!.bottom);
  expect(Math.max(button!.left - text!.right, text!.left - button!.right)).toBeGreaterThanOrEqual(0);
  expect((button!.top + button!.bottom) / 2).toBeCloseTo((text!.top + text!.bottom) / 2, 0);
});
