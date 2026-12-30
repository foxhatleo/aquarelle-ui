import "../src/styles/styles.css";
import "../src/chat/styles.css";
import { expect, onTestFinished, test, vi } from "vitest";
import { commands, page, userEvent } from "vitest/browser";

import { Chat, Transcript, type ChatActions, type ChatStream, type Message } from "../src/chat/index.js";
import { render } from "./render.js";

const quiet = () => {};
const message = page.getByRole("textbox", { name: "Message" });
const editor = page.getByRole("textbox", { name: "Edit question" });
const edit = page.getByRole("button", { name: "Edit question" });
const cancel = page.getByRole("button", { name: "Cancel" });
const send = page.getByRole("button", { name: "Send" });
const retry = page.getByRole("button", { name: "Retry" });
const restore = page.getByRole("button", { name: "Restore previous version" });
const warning = page.getByText("Sending replaces the messages after this question.");
const text = (id: string, author: Message["author"], words: string): Message => ({
  id,
  author,
  parts: [{ type: "text", text: words }],
});
const history = [
  text("q1", "user", "First"),
  text("a1", "assistant", "One"),
  { ...text("q2", "user", "Second"), parts: [...text("", "user", "Second").parts, { type: "file", name: "log.csv" }] },
  text("a2", "assistant", "Two"),
] satisfies Message[];
const press = async (button: typeof edit) => {
  (button.element() as HTMLElement).focus();
  await userEvent.keyboard("{Enter}");
};

test("an earlier question is edited in its place, with a warning", async () => {
  const seen: (string | undefined)[] = [];
  const stream: ChatStream = async function* ({ prompt }) {
    seen.push(prompt);
    yield "Eins";
  };
  await render(<Chat stream={stream} defaultMessages={history} defaultDraft="And June?" />);
  await press(edit.first());
  await expect.element(editor).toHaveFocus();
  await expect.element(editor).toHaveValue("First");
  await expect.element(editor).toHaveAccessibleDescription("Sending replaces the messages after this question.");
  // One field at a time. The composer keeps its draft and its status.
  await expect.element(message).not.toBeInTheDocument();
  await expect.element(page.getByRole("status")).toBeInTheDocument();
  await expect.element(page.getByRole("button", { name: "Regenerate" })).not.toBeInTheDocument();
  expect(await commands.audit()).toEqual([]);
  await userEvent.keyboard(" station");
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByText("Eins")).toBeVisible();
  expect(seen).toEqual(["First station"]);
  await expect.element(page.getByRole("article")).toHaveLength(2);
  await expect.element(message).toHaveFocus();
  await expect.element(message).toHaveValue("And June?");
});

test("Cancel returns to the button and changes nothing", async () => {
  await render(<Chat stream={async function* () {}} defaultMessages={history} defaultDraft="And June?" />);
  await press(edit.nth(1));
  await expect.element(editor).toHaveValue("Second");
  // The files of the question stay with it, so they are shown.
  await expect.element(page.getByText("log.csv")).toBeVisible();
  await userEvent.fill(editor, "Changed");
  await press(cancel);
  await expect.element(editor).not.toBeInTheDocument();
  await expect.element(edit.nth(1)).toHaveFocus();
  await expect.element(page.getByText("Second")).toBeVisible();
  await expect.element(message).toHaveValue("And June?");
  await press(edit.nth(1));
  await expect.element(editor).toHaveValue("Second");
});

test("the last question without a reply replaces nothing", async () => {
  await render(<Transcript messages={history.slice(0, 1)} onEdit={quiet} />);
  await press(edit);
  await expect.element(editor).toHaveFocus();
  await expect.element(warning).not.toBeInTheDocument();
  await expect.element(editor).not.toHaveAttribute("aria-describedby");
});

test("a slow and then failed edit keeps the question, and the previous version returns", async () => {
  let fail = quiet;
  const stream: ChatStream = async function* () {
    await new Promise((_, reject) => (fail = () => reject(new Error("offline"))));
    yield "Never";
  };
  await render(<Chat stream={stream} defaultMessages={history} onError={quiet} />);
  await press(edit.first());
  await userEvent.fill(editor, "First station");
  await userEvent.click(send);
  // The edit is visible before the first word of the reply.
  await expect.element(page.getByText("Waiting for a reply…").first()).toBeVisible();
  await expect.element(page.getByRole("article")).toHaveLength(1);
  await expect.element(page.getByText("First station")).toBeVisible();
  await expect.element(edit).not.toBeInTheDocument();
  await expect.element(restore).not.toBeInTheDocument();
  await expect.element(message).toHaveFocus();
  fail();
  await expect.element(retry).toBeVisible();
  await expect.element(page.getByText("First station")).toBeVisible();
  await press(retry);
  await expect.element(restore).not.toBeInTheDocument();
  await userEvent.click(page.getByRole("button", { name: "Stop" }));
  await expect.element(retry).toBeVisible();
  await press(restore);
  await expect.element(page.getByRole("article")).toHaveLength(4);
  await expect.element(page.getByText("Two")).toBeVisible();
  await expect.element(message).toHaveFocus();
  await expect.element(message).toHaveValue("");
  await expect.element(retry).not.toBeInTheDocument();
});

test.for(["fails", "succeeds"] as const)(
  "a question that returned to the composer stays there when an edit %s",
  async (outcome) => {
    const requests: [string, string[] | undefined][] = [];
    let online = false;
    const stream: ChatStream = async function* ({ prompt, attachments }) {
      requests.push([prompt, attachments?.map(({ name }) => name)]);
      await new Promise((resolve) => setTimeout(resolve, 20));
      if (!online) throw new Error("offline");
      yield `About ${prompt}`;
    };
    const file = { type: "file", id: "log", name: "june.csv" } as const;
    await render(
      <Chat
        stream={stream}
        defaultMessages={history}
        defaultAttachments={[file]}
        onError={quiet}
        settings={{ a: 1 }}
      />,
    );
    await userEvent.fill(message, "And June?");
    await userEvent.keyboard("{Enter}");
    await expect.element(retry).toBeVisible();
    const listed = page.getByRole("button", { name: "Remove june.csv" });
    online = outcome === "succeeds";
    await press(edit.first());
    await userEvent.fill(editor, "Erste");
    await userEvent.keyboard("{Enter}");
    // The edit has taken the question out of the conversation, so this is its only copy.
    await expect.element(online ? page.getByText("About Erste") : retry).toBeVisible();
    await expect.element(message).toHaveValue("And June?");
    await expect.element(listed).toBeVisible();
    online = true;
    if (outcome === "fails") {
      await press(retry);
      await expect.element(page.getByText("About Erste")).toBeVisible();
      await expect.element(message).toHaveValue("And June?");
    }
    await userEvent.click(message);
    await userEvent.keyboard("{Enter}");
    await expect.element(page.getByText("About And June?")).toBeVisible();
    expect(requests.at(-1)).toEqual(["And June?", ["june.csv"]]);
    await expect.element(message).toHaveValue("");
    await expect.element(listed).not.toBeInTheDocument();
  },
);

test("Enter sends the returned question and not the edit that failed after it", async () => {
  const prompts: string[] = [];
  const stream: ChatStream = async function* ({ prompt }) {
    prompts.push(prompt);
    await new Promise((resolve) => setTimeout(resolve, 20));
    if (prompts.length < 3) throw new Error("offline");
    yield `About ${prompt}`;
  };
  await render(<Chat stream={stream} defaultMessages={history} onError={quiet} />);
  await userEvent.fill(message, "And June?");
  await userEvent.keyboard("{Enter}");
  await expect.element(retry).toBeVisible();
  await press(edit.first());
  await userEvent.fill(editor, "Erste");
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByText("Erste")).toBeVisible();
  await expect.element(retry).toBeVisible();
  await userEvent.click(message);
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByText("About And June?")).toBeVisible();
  expect(prompts).toEqual(["And June?", "Erste", "And June?"]);
});

test("the previous version returns after a reply that only used a tool", async () => {
  const stream: ChatStream = async function* () {
    yield { type: "tool", name: "Lookup", status: "success" };
  };
  await render(<Chat stream={stream} defaultMessages={history} />);
  await press(edit.first());
  await userEvent.fill(editor, "Erste");
  await userEvent.keyboard("{Enter}");
  await expect.element(restore).toBeVisible();
  await expect.element(retry).not.toBeInTheDocument();
  expect(await commands.audit()).toEqual([]);
  // One field at a time, as after a failure.
  await press(edit);
  await expect.element(restore).not.toBeInTheDocument();
  await press(cancel);
  await press(restore);
  await expect.element(page.getByRole("article")).toHaveLength(4);
  await expect.element(message).toHaveFocus();
  await expect.element(restore).not.toBeInTheDocument();
});

test("a failed question offers no previous version", async () => {
  const stream: ChatStream = () => {
    throw new Error("offline");
  };
  await render(<Chat stream={stream} onError={quiet} />);
  await userEvent.fill(message, "First");
  await userEvent.keyboard("{Enter}");
  await expect.element(retry).toBeVisible();
  await expect.element(restore).not.toBeInTheDocument();
});

test("a host that owns the session gets the ID and the text", async () => {
  const onEdit = vi.fn<NonNullable<ChatActions["onEdit"]>>();
  const onRestore = vi.fn<() => void>();
  const session = { messages: history, status: "failed" } as const;
  const actions = { session, onSend: () => true, onStop: quiet, onRetry: quiet };
  const { rerender } = await render(<Chat {...actions} settings={{ effort: "Low" }} />);
  await expect.element(retry).toBeVisible();
  await expect.element(edit).not.toBeInTheDocument();
  await expect.element(restore).not.toBeInTheDocument();
  await rerender(<Chat {...actions} onEdit={onEdit} onRestore={onRestore} />);
  await press(restore);
  expect(onRestore).toHaveBeenCalledOnce();
  await press(edit.first());
  await userEvent.fill(editor, " ");
  await userEvent.keyboard("{Enter}");
  await expect.element(send).toHaveAttribute("aria-disabled", "true");
  await userEvent.fill(editor, "Erste");
  await userEvent.click(send);
  expect(onEdit.mock.calls).toEqual([["q1", "Erste"]]);
});

test("a reply that starts elsewhere keeps the edit and brings Stop back", async () => {
  const onEdit = vi.fn<NonNullable<ChatActions["onEdit"]>>();
  const actions = { onSend: () => true, onStop: quiet, onRetry: quiet, onEdit };
  const { rerender } = await render(<Chat {...actions} session={{ messages: history, status: "idle" }} />);
  await press(edit.first());
  await userEvent.fill(editor, "Erste");
  await rerender(<Chat {...actions} session={{ messages: history, status: "streaming" }} />);
  await expect.element(page.getByRole("button", { name: "Stop" })).toBeVisible();
  await expect.element(editor).toHaveValue("Erste");
  (editor.element() as HTMLElement).focus();
  await userEvent.keyboard("{Enter}");
  expect(onEdit).not.toHaveBeenCalled();
  await rerender(<Chat {...actions} session={{ messages: history, status: "complete" }} />);
  await userEvent.keyboard("{Enter}");
  expect(onEdit.mock.calls).toEqual([["q1", "Erste"]]);
  // Another conversation has no such question, and coming back does not open the field again.
  await press(edit.first());
  await rerender(<Chat {...actions} session={{ messages: [], status: "idle" }} />);
  await expect.element(message).toBeVisible();
  await rerender(<Chat {...actions} session={{ messages: history, status: "idle" }} />);
  await expect.element(editor).not.toBeInTheDocument();
});

test("the sending key of the composer also applies to an edit", async () => {
  const onEdit = vi.fn<(id: string, words: string) => void>();
  const actions = { session: { messages: history, status: "idle" }, onSend: () => true, onStop: quiet } as const;
  await render(<Chat {...actions} onRetry={quiet} onEdit={onEdit} submitKey="mod+enter" />);
  await press(edit.first());
  await userEvent.keyboard("{Enter}again");
  await expect.element(editor).toHaveValue("First\nagain");
  expect(onEdit).not.toHaveBeenCalled();
  await userEvent.keyboard("{Control>}{Enter}{/Control}");
  expect(onEdit.mock.calls).toEqual([["q1", "First\nagain"]]);
});

test("a separate transcript keeps focus when an edit starts", async () => {
  const start = vi.fn<(id: string, words: string) => void>();
  await render(<Transcript messages={history} onEdit={start} />);
  await press(edit.first());
  await userEvent.keyboard("{Enter}");
  expect(start.mock.calls).toEqual([["q1", "First"]]);
  await expect.element(page.getByRole("region", { name: "Conversation" })).toHaveFocus();
});

test("the last question shows its button and earlier ones on hover and focus", async () => {
  await render(<Transcript messages={history} onEdit={quiet} />);
  const shown = (i: number) => getComputedStyle(edit.nth(i).element()).opacity;
  expect([shown(0), shown(1)]).toEqual(["0", "1"]);
  await userEvent.hover(page.getByText("First"));
  await expect.poll(() => shown(0)).toBe("1");
  await userEvent.hover(page.getByText("Two"));
  await expect.poll(() => shown(0)).toBe("0");
  (edit.first().element() as HTMLElement).focus();
  await expect.poll(() => shown(0)).toBe("1");
});

test.for(["ltr", "rtl"] as const)("the button and the field fit a narrow chat (%s)", async (direction) => {
  const long = [text("q1", "user", "Which station is deeper than the one at the North Jetty? ".repeat(3)), history[1]!];
  await render(
    <div style={{ inlineSize: 288 }}>
      <Transcript messages={long} onEdit={quiet} labels={{ cancel: "Bearbeitung abbrechen", send: "Neu senden" }} />
    </div>,
    { direction },
  );
  const region = page.getByRole("region").element();
  const [button, bubble] = [edit.element(), page.getByRole("article").first().element()].map((node) =>
    node.getBoundingClientRect(),
  );
  // Beside the question, on the side that is free, and large enough to hit.
  const gap = direction === "ltr" ? bubble!.left - button!.right : button!.left - bubble!.right;
  expect(gap).toBeGreaterThan(0);
  expect(gap).toBeLessThan(16);
  expect(button!.left).toBeGreaterThanOrEqual(region.getBoundingClientRect().left);
  expect(Math.min(button!.width, button!.height)).toBeGreaterThanOrEqual(24);
  await press(edit);
  await expect.element(editor).toBeVisible();
  expect(region.scrollWidth).toBeLessThanOrEqual(region.clientWidth);
  // The buttons end near the corner, and the words before them start with the text of the field.
  const field = document.querySelector(".aq-edit")!.getBoundingClientRect();
  const row = document.querySelector(".aq-edit > :last-child")!.getBoundingClientRect();
  const sides = [row.left - field.left, field.right - row.right];
  const [start, end] = direction === "ltr" ? sides : sides.toReversed();
  expect(start).toBeGreaterThan(end!);
  // The transcript scrolls, so it would cut off an outline outside the field.
  expect(getComputedStyle(document.querySelector(".aq-edit")!).outlineOffset).toBe("-2px");
});

test("a field that makes the transcript a little too long is not cut off at its top", async () => {
  await render(<Chat stream={async function* () {}} defaultMessages={history.slice(0, 2)} />);
  await press(edit);
  const region = page.getByRole("region").element();
  const field = document.querySelector(".aq-edit")!;
  const hidden = () => region.scrollHeight - region.clientHeight;
  const needed = Math.ceil(region.firstElementChild!.getBoundingClientRect().height);
  const resize = (size: number) =>
    document.querySelector<HTMLElement>(".aq-chat")!.style.setProperty("--aq-chat-block-size", `${size}px`);
  resize(needed - 2);
  await expect.poll(hidden).toBe(2);
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  expect(field.getBoundingClientRect().top).toBeGreaterThanOrEqual(region.getBoundingClientRect().top);
  // Without room for all of it, the end with the text that is being written matters more.
  const { height } = field.getBoundingClientRect();
  resize(Math.floor(height) - 20);
  await expect.poll(hidden).toBeGreaterThan(20);
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  expect(field.getBoundingClientRect().bottom).toBeLessThanOrEqual(region.getBoundingClientRect().bottom + 1);
});

test("a question with only files opens an empty field that says what it is for", async () => {
  const files: Message = { id: "q1", author: "user", parts: [{ type: "file", name: "log.csv" }] };
  const { rerender } = await render(<Transcript messages={[files]} onEdit={quiet} />);
  await press(edit);
  await expect.element(editor).toHaveAttribute("placeholder", "Message");
  await rerender(<Transcript messages={[files]} onEdit={quiet} labels={{ placeholder: "Ask about the notes" }} />);
  await expect.element(editor).toHaveAttribute("placeholder", "Ask about the notes");
});

test("a printed conversation leaves out the buttons of an open edit", async () => {
  await render(<Transcript messages={history} onEdit={quiet} />);
  await userEvent.click(edit.first());
  await expect.element(cancel).toBeVisible();
  await commands.media("print");
  onTestFinished(() => commands.media("screen"));
  await expect.element(cancel).not.toBeInTheDocument();
  await expect.element(page.getByText("First")).toBeVisible();
});
