import "../src/styles/styles.css";
import "../src/chat/styles.css";
import { Activity, useState } from "react";
import { flushSync } from "react-dom";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import { Chat, Transcript, type ChatStream, type Message } from "../src/chat/index.js";
import { render } from "./render.js";

const line = (i: number): Message => ({
  id: `old-${i}`,
  author: i % 2 ? "assistant" : "user",
  parts: [{ type: "text", text: `Message ${i}` }],
});
const history = Array.from({ length: 30 }, (_, i) => line(i));
const field = page.getByRole("textbox");
const latest = page.getByRole("button", { name: "Jump to latest" });
const fresh = page.getByRole("button", { name: "New reply below" });
const region = () => page.getByRole("region", { name: "Conversation" }).element();
/** Pixels between the end of the conversation and the visible edge. */
const below = () => region().scrollHeight - region().scrollTop - region().clientHeight;
async function scrollUp() {
  region().scrollTop = 0;
  await expect.element(latest).toBeVisible();
}
/** Whether an element is inside the visible part of the transcript. */
function shown(node: Element | null) {
  const view = region().getBoundingClientRect();
  const box = node?.getBoundingClientRect();
  return !!box && box.top >= view.top - 1 && box.bottom <= view.bottom + 1;
}

test("a question sent while reading earlier turns comes into view, and so does its reply", async () => {
  const steps = [Promise.withResolvers<void>(), Promise.withResolvers<void>()] as const;
  const stream: ChatStream = async function* () {
    await steps[0].promise;
    yield "First line";
    await steps[1].promise;
    yield ", then more\nof\nit";
  };
  await render(<Chat stream={stream} defaultMessages={history} />);
  await scrollUp();
  await userEvent.fill(field, "My new question");
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByText("My new question")).toBeVisible();
  await expect.poll(() => shown(page.getByText("My new question").element())).toBe(true);
  await expect.element(latest).not.toBeInTheDocument();
  steps[0].resolve();
  await expect.element(page.getByText("First line")).toBeVisible();
  steps[1].resolve();
  await expect.element(page.getByRole("article").last()).toHaveTextContent("First line, then more of it");
  await expect.poll(below).toBeLessThan(3);
});

test("repeating a question that failed comes into view although it keeps its ID", async () => {
  let online = false;
  const stream: ChatStream = async function* () {
    if (!online) throw new Error("offline");
    yield await new Promise<string>(() => {});
  };
  await render(<Chat stream={stream} defaultMessages={history} onError={() => {}} />);
  await userEvent.fill(field, "My new question");
  await userEvent.keyboard("{Enter}");
  await expect.element(field).toHaveValue("My new question");
  await scrollUp();
  online = true;
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => shown(document.querySelector(".aq-pending"))).toBe(true);
});

test("a reply that arrives while the reader looks elsewhere holds the position and changes the button", async () => {
  const show = (messages: Message[], status: "streaming" | "failed" = "streaming") => (
    <Transcript messages={messages} status={status} />
  );
  const reply = (text: string): Message => ({ id: "new", author: "assistant", parts: [{ type: "text", text }] });
  const question = { ...line(30), id: "question" };
  const { rerender } = await render(show([...history, question]));
  await scrollUp();
  region().scrollTop = 200;
  await expect.poll(() => region().scrollTop).toBe(200);
  await expect.element(latest).toBeVisible();
  await rerender(show([...history, question, reply("South")]));
  await expect.element(fresh).toBeVisible();
  expect(region().scrollTop).toBe(200);
  // A failure is an outcome of the reply, not more of it.
  await rerender(show([...history, question, { ...reply("South"), interrupted: true }], "failed"));
  await expect.element(latest).toBeVisible();
  await rerender(show([...history, question, reply("South pier")]));
  await userEvent.click(fresh);
  await expect.poll(below).toBeLessThan(3);
  await expect.element(fresh).not.toBeInTheDocument();
  await expect.element(latest).not.toBeInTheDocument();
});

test("earlier messages that load above the reader do not move the page or announce a reply", async () => {
  const { rerender } = await render(<Transcript messages={history} />);
  await scrollUp();
  const top = () => page.getByText("Message 0", { exact: true }).element().getBoundingClientRect().top;
  const before = top();
  const older = Array.from({ length: 10 }, (_, i) => ({ ...line(i), id: `older-${i}`, parts: [] }));
  await rerender(<Transcript messages={[...older, ...history]} />);
  await expect.poll(() => Math.abs(top() - before)).toBeLessThan(2);
  await expect.element(latest).toBeVisible();
});

test("a conversation that was hidden returns to where the reader was", async () => {
  const show = (mode: "visible" | "hidden") => (
    <Activity mode={mode}>
      <Transcript messages={history} status="sending" />
    </Activity>
  );
  const { rerender } = await render(show("visible"));
  await scrollUp();
  await rerender(show("hidden"));
  await rerender(show("visible"));
  await expect.element(latest).toBeVisible();
  expect(region().scrollTop).toBeLessThan(3);
});

test("a shorter reply that grows again at once does not look like scrolling up", async () => {
  const text = (lines: number) => Array.from({ length: lines }, (_, i) => `Line ${i + 1}`).join("\n");
  const reply = (lines: number): Message => ({
    id: "new",
    author: "assistant",
    parts: [{ type: "text", text: text(lines) }],
  });
  function Replaced() {
    const [lines, show] = useState(30);
    return (
      <>
        <button
          onClick={() => {
            // Both fall between two frames, and anything on the page can measure it in between.
            flushSync(() => show(1));
            expect(below()).toBeLessThan(3);
            flushSync(() => show(12));
          }}
        >
          Another reply
        </button>
        <Transcript messages={[...history, line(30), reply(lines)]} status="streaming" />
      </>
    );
  }
  await render(<Replaced />);
  await expect.poll(below).toBeLessThan(3);
  await userEvent.click(page.getByRole("button", { name: "Another reply" }));
  expect(region().textContent).toContain("Line 12");
  // The scroll event of the shorter reply comes with the next frame.
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  await expect.element(latest).not.toBeInTheDocument();
  await expect.poll(below).toBeLessThan(3);
});
