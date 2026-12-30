import "../src/styles/styles.css";
import "../src/code/styles.css";
import "../src/chat/styles.css";
import { expect, onTestFinished, test, vi } from "vitest";
import { commands, page, userEvent } from "vitest/browser";

import {
  Chat,
  Transcript,
  useChatSession,
  type ChatActions,
  type ChatStream,
  type Message,
} from "../src/chat/index.js";
import { render } from "./render.js";

const quiet = () => {};
const field = page.getByRole("textbox");
const copy = page.getByRole("button", { name: "Copy reply" });
const regenerate = page.getByRole("button", { name: "Regenerate" });
const retry = page.getByRole("button", { name: "Retry" });
const text = (id: string, author: Message["author"], words: string): Message => ({
  id,
  author,
  parts: [{ type: "text", text: words }],
});
const history = [
  text("q1", "user", "First"),
  text("a1", "assistant", "One"),
  text("q2", "user", "Second"),
  text("a2", "assistant", "Two"),
];
function clipboard(write: (value: string) => Promise<void> = async () => {}) {
  const spy = vi.spyOn(navigator.clipboard, "writeText").mockImplementation(write);
  onTestFinished(() => spy.mockRestore());
  return spy;
}
const row = (id: string) => document.querySelector<HTMLElement>(`[data-key="${id}"] .aq-reply-actions`)!;

test("Copy takes the text and code of a reply and says so", async () => {
  const write = clipboard();
  const answer: Message = {
    id: "a1",
    author: "assistant",
    parts: [
      { type: "reasoning", text: "Hmm" },
      { type: "text", text: "Two stations.\n\n" },
      { type: "tool", name: "Lookup", status: "success", detail: "18 samples" },
      { type: "code", source: "const deep = 12;\n" },
      { type: "text", text: "Done" },
    ],
  };
  await render(<Transcript messages={[history[0]!, answer]} />);
  await expect.element(regenerate).not.toBeInTheDocument();
  const drawing = () => copy.element().querySelector("path")!.getAttribute("d");
  const before = drawing();
  (copy.element() as HTMLElement).focus();
  await userEvent.keyboard("{Enter}");
  expect(write.mock.calls).toEqual([["Two stations.\n\nconst deep = 12;\n\nDone"]]);
  const live = row("a1").querySelector<HTMLElement>("[aria-live]")!;
  await expect.element(live).toHaveTextContent("Copied");
  expect(live.getBoundingClientRect().width).toBeLessThanOrEqual(1);
  // A tick takes the place of the icon. The name stays, so that nobody hears the result twice.
  expect(drawing()).not.toBe(before);
  await expect.element(copy).toHaveFocus();
  expect(await commands.audit()).toEqual([]);
  await expect.poll(drawing, { timeout: 4000 }).toBe(before);
  await expect.element(live).toBeEmptyDOMElement();
});

test("a copy that is refused says what to do instead", async () => {
  clipboard(() => Promise.reject(new Error("denied")));
  await render(<Transcript messages={history.slice(0, 2)} labels={{ copyFailed: "Bitte von Hand kopieren." }} />);
  await userEvent.click(copy);
  await expect.element(page.getByText("Bitte von Hand kopieren.")).toBeVisible();
});

test("questions and replies without text or code offer no copy", async () => {
  const chart: Message = { id: "a1", author: "assistant", parts: [{ type: "data-chart", data: 1 }] };
  await render(<Transcript messages={[history[0]!, chart]} />);
  expect(document.querySelector(".aq-reply-actions")).toBeNull();
});

test("the last reply shows its actions and earlier ones on hover and focus", async () => {
  await render(<Transcript messages={history} status="complete" onRegenerate={quiet} />);
  const shown = (id: string) => getComputedStyle(row(id)).opacity;
  expect([shown("a1"), shown("a2")]).toEqual(["0", "1"]);
  await expect.element(regenerate).toHaveLength(1);
  expect(row("a2").contains(regenerate.element())).toBe(true);
  await userEvent.hover(page.getByText("One"));
  await expect.poll(() => shown("a1")).toBe("1");
  await userEvent.hover(page.getByText("Two"));
  await expect.poll(() => shown("a1")).toBe("0");
  (copy.first().element() as HTMLElement).focus();
  await expect.poll(() => shown("a1")).toBe("1");
});

test.for(["ltr", "rtl"] as const)("the actions are small icons in line with the words (%s)", async (direction) => {
  const file: Message = { id: "q3", author: "user", parts: [{ type: "file", id: "log", name: "log.csv" }] };
  const long = text("q0", "user", "Compare the stations along the whole shore. ".repeat(6));
  const { container } = await render(
    <div style={{ inlineSize: 480 }}>
      <Transcript showAuthor={false} messages={[long, ...history, file]} onRegenerate={quiet} onEdit={quiet} />
      <Transcript messages={history} onRegenerate={quiet} aria-label="Second" />
    </div>,
    { direction },
  );
  const box = (element: Element) => element.getBoundingClientRect();
  const start = (element: Element) => (direction === "ltr" ? box(element).left : -box(element).right);
  const icons = container.querySelectorAll(":is(.aq-reply-actions, [data-key]) > button");
  expect(icons.length).toBe(4 + 2 + 3);
  for (const button of icons) {
    expect(box(button)).toMatchObject({ width: 24, height: 24 });
    expect(button.getAttribute("title")).toBe(button.getAttribute("aria-label"));
    expect(button.textContent).toBe("");
  }
  // The icon starts where the words do, and its box is whole in spite of the scrolling region.
  for (const actions of container.querySelectorAll(".aq-reply-actions")) {
    const words = actions.parentElement!.querySelector(".aq-text > p")!;
    expect(start(actions.querySelector("svg")!)).toBeCloseTo(start(words), 0);
    const region = actions.closest(".aq-transcript")!;
    expect(start(actions.querySelector("button")!)).toBeGreaterThanOrEqual(start(region) - 0.1);
    expect(region.scrollWidth).toBeLessThanOrEqual(region.clientWidth);
  }
  // Edit stands beside the first line, however many follow and whatever their size.
  for (const [id, line] of [
    ["q0", ".aq-text > p"],
    ["q1", ".aq-text > p"],
    ["q3", ".aq-file bdi"],
  ]) {
    const turn = container.querySelector(`[data-key="${id}"]`)!;
    const range = document.createRange();
    range.selectNodeContents(turn.querySelector(line!)!);
    const first = range.getClientRects()[0]!;
    const icon = box(turn.querySelector(".aq-edit-button svg")!);
    expect(Math.abs((icon.top + icon.bottom) / 2 - (first.top + first.bottom) / 2), id).toBeLessThanOrEqual(1.5);
  }
});

test("Regenerate needs a question, a finished reply and a session that offers it", async () => {
  const welcome = text("welcome", "assistant", "Hello");
  const { rerender } = await render(<Transcript messages={[welcome]} onRegenerate={quiet} />);
  // A greeting answers nothing, so there is no reply to copy or replace.
  await expect.element(page.getByText("Hello")).toBeVisible();
  expect(document.querySelector(".aq-reply-actions")).toBeNull();
  for (const status of ["sending", "streaming", "failed", "stopped"] as const) {
    await rerender(<Transcript messages={history} status={status} onRegenerate={quiet} />);
    await expect.element(regenerate).not.toBeInTheDocument();
  }
  await rerender(<Transcript messages={history} />);
  await expect.element(regenerate).not.toBeInTheDocument();
  await rerender(<Transcript messages={history} onRegenerate={quiet} labels={{ regenerate: "Neu antworten" }} />);
  await expect.element(page.getByRole("button", { name: "Neu antworten" })).toBeVisible();
});

test("Regenerate keeps the old reply until the new one starts, and focus and draft in the field", async () => {
  let attempt = 0;
  let next = quiet;
  const stream: ChatStream = async function* ({ settings }) {
    if (++attempt === 1) throw new Error("offline");
    await new Promise<void>((resolve) => (next = resolve));
    yield `Zwei with ${String(settings?.effort)} effort`;
  };
  await render(
    <Chat
      stream={stream}
      defaultMessages={history}
      settings={{ effort: "Low" }}
      onError={quiet}
      defaultDraft="And June?"
    />,
  );
  (regenerate.element() as HTMLElement).focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(field).toHaveFocus();
  await expect.element(retry).toBeVisible();
  await expect.element(page.getByText("Two")).toBeVisible();
  await expect.element(page.getByText("Reply interrupted")).not.toBeInTheDocument();
  await userEvent.click(retry);
  await expect.element(page.getByText("Waiting for a reply…").first()).toBeVisible();
  await expect.element(page.getByText("Two")).toBeVisible();
  next();
  await expect.element(page.getByText("Zwei with Low effort")).toBeVisible();
  await expect.element(page.getByText("Two")).not.toBeInTheDocument();
  await expect.element(field).toHaveValue("And June?");
  await expect.element(field).toHaveFocus();
});

test("a host that owns the session gets the reply and a snapshot of the settings", async () => {
  const onRegenerate = vi.fn<NonNullable<ChatActions["onRegenerate"]>>();
  const session = { messages: history, status: "complete" } as const;
  const actions = { session, onSend: () => true, onStop: quiet, onRetry: quiet };
  const { rerender } = await render(<Chat {...actions} />);
  await expect.element(regenerate).not.toBeInTheDocument();
  await rerender(<Chat {...actions} onRegenerate={onRegenerate} />);
  await userEvent.click(regenerate);
  await rerender(<Chat {...actions} onRegenerate={onRegenerate} settings={{ effort: "Low" }} />);
  await userEvent.click(regenerate);
  expect(onRegenerate.mock.calls).toEqual([["a2"], ["a2", { effort: "Low" }]]);
  // While a new question waits for the host, the last reply is no longer the one to replace.
  await rerender(<Chat {...actions} onSend={() => new Promise<boolean>(() => {})} onRegenerate={onRegenerate} />);
  await userEvent.fill(field, "Third");
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByText("Sending…")).toBeVisible();
  await expect.element(regenerate).not.toBeInTheDocument();
});

test("a separate transcript keeps focus when Regenerate leaves", async () => {
  const start = vi.fn<(id: string) => void>();
  const { rerender } = await render(<Transcript messages={history} onRegenerate={start} />);
  (regenerate.element() as HTMLElement).focus();
  await userEvent.keyboard("{Enter}");
  expect(start.mock.calls).toEqual([["a2"]]);
  await rerender(<Transcript messages={history} status="sending" onRegenerate={start} />);
  await expect.element(page.getByRole("region", { name: "Conversation" })).toHaveFocus();
});

function Threads({ stream }: { stream: ChatStream }) {
  const { setMessages, ...actions } = useChatSession(stream, [], { onError: quiet });
  return (
    <>
      <button onClick={() => setMessages([])}>New conversation</button>
      <button onClick={() => setMessages(history)}>Open yesterday</button>
      <Chat {...actions} />
    </>
  );
}

test("another conversation drops the running question instead of offering it again", async () => {
  const stream: ChatStream = async function* ({ signal }) {
    await new Promise<void>((resolve) => signal.addEventListener("abort", () => resolve()));
    yield "Late";
  };
  await render(<Threads stream={stream} />);
  await userEvent.fill(field, "Old question");
  await userEvent.keyboard("{Enter}");
  await expect.element(field).toHaveValue("");
  await userEvent.click(page.getByRole("button", { name: "New conversation" }));
  await expect.element(page.getByText("Ask a question to begin.")).toBeVisible();
  await expect.element(page.getByRole("article")).toHaveLength(0);
  await expect.element(field).toHaveValue("");
  await expect.element(page.getByRole("status")).toBeEmptyDOMElement();
  await expect.element(page.getByText("Late")).not.toBeInTheDocument();
});

test("a question that failed in another conversation is asked anew here", async () => {
  const prompts: (string | undefined)[] = [];
  const stream: ChatStream = ({ messages }) => {
    prompts.push(messages.at(-1)?.id);
    throw new Error("offline");
  };
  await render(<Threads stream={stream} />);
  await userEvent.fill(field, "Compare");
  await userEvent.keyboard("{Enter}");
  await expect.element(retry).toBeVisible();
  await userEvent.click(page.getByRole("button", { name: "Open yesterday" }));
  await expect.element(retry).not.toBeInTheDocument();
  await userEvent.click(regenerate);
  await expect.element(retry).toBeVisible();
  // The text in the field is not the turn that failed last, so Send must not repeat that one.
  await expect.element(field).toHaveValue("Compare");
  await userEvent.click(page.getByRole("button", { name: "Send" }));
  await expect.element(page.getByRole("article", { name: "You" })).toHaveLength(3);
  expect(prompts[1]).toBe("q2");
});

test.for([0, 1])("a conversation of %s messages offers no way to its end", async (count) => {
  const long = Array.from({ length: 40 }, (_, i) => text(`m${i}`, i % 2 ? "assistant" : "user", `Message ${i}`));
  const { rerender } = await render(<Transcript messages={long} />);
  const region = page.getByRole("region", { name: "Conversation" }).element();
  region.scrollTop = 0;
  const latest = page.getByRole("button", { name: "Jump to latest" });
  await expect.element(latest).toBeVisible();
  await rerender(<Transcript messages={history.slice(1, 1 + count)} />);
  await expect.element(latest).not.toBeInTheDocument();
});

test.for(["ltr", "rtl"] as const)("the actions fit a narrow chat below their reply (%s)", async (direction) => {
  await render(
    <div style={{ inlineSize: 288 }}>
      <Transcript
        messages={history}
        onRegenerate={quiet}
        labels={{ copy: "Antwort in die Zwischenablage kopieren", regenerate: "Antwort noch einmal erstellen" }}
      />
    </div>,
    { direction },
  );
  const region = page.getByRole("region").element();
  expect(region.scrollWidth).toBeLessThanOrEqual(region.clientWidth);
  const words = page.getByText("Two").element().getBoundingClientRect();
  expect(row("a2").getBoundingClientRect().top).toBeGreaterThanOrEqual(words.bottom);
  const [box, first] = [region.getBoundingClientRect(), row("a2").querySelector("button")!.getBoundingClientRect()];
  if (direction === "ltr") expect(first.left).toBeCloseTo(box.left, 0);
  else expect(first.right).toBeCloseTo(box.right, 0);
});
