import "../src/chat/styles.css";
import { useState } from "react";
import { beforeEach, expect, test, vi } from "vitest";
import { commands, page, userEvent } from "vitest/browser";

import { Chat, Composer, Transcript, type ChatSession, type ChatStream, type Message } from "../src/chat/index.js";
import { render } from "./render.js";

const field = page.getByRole("textbox");
const retry = page.getByRole("button", { name: "Retry" });
const outcome = () => document.querySelector<HTMLElement>(".aq-outcome");
const quiet = () => {};
async function ask(text = "Compare stations") {
  await userEvent.fill(field, text);
  await userEvent.keyboard("{Enter}");
}
/** Fails until `online`, then waits for `finish` before it replies. */
let online = false;
let finish = quiet;
const stream: ChatStream = async function* ({ prompt }) {
  if (!online) throw new Error("offline");
  await new Promise<void>((resolve) => (finish = resolve));
  yield `About ${prompt}`;
};
beforeEach(() => {
  online = false;
});

test("Retry sits below the question that failed and hands focus and the draft to the field", async () => {
  await render(<Chat stream={stream} onError={quiet} />);
  await ask();
  await expect.element(page.getByText("Reply failed. Try again.").first()).toBeVisible();
  await expect.element(field).toHaveValue("Compare stations");
  expect(outcome()!.contains(retry.element())).toBe(true);
  // The status is announced from the composer without a second visible copy.
  expect(page.getByRole("status").element().getBoundingClientRect().width).toBe(1);
  await expect.element(page.getByText("Not answered")).not.toBeVisible();
  expect(await commands.audit()).toEqual([]);

  online = true;
  (retry.element() as HTMLElement).focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(field).toHaveFocus();
  await expect.element(field).toHaveValue("");
  await expect.element(page.getByText("Waiting for a reply…").first()).toBeVisible();
  await expect.element(page.getByText("Not answered")).not.toBeVisible();
  finish();
  await expect.element(page.getByText("About Compare stations")).toBeVisible();
  await expect.element(page.getByText("Not answered")).not.toBeInTheDocument();
  await expect.element(field).toHaveFocus();
});

test("Retry with the pointer leaves a newer draft alone", async () => {
  await render(<Chat stream={stream} onError={quiet} />);
  await ask();
  await userEvent.fill(field, "What about June?");
  online = true;
  await userEvent.click(retry);
  await expect.element(page.getByText("Waiting for a reply…").first()).toBeVisible();
  await expect.element(field).toHaveValue("What about June?");
  await expect.element(field).toHaveFocus();
});

test("a question without a reply is marked once the conversation moves on", async () => {
  await render(<Chat stream={stream} onError={quiet} labels={{ unanswered: "No answer" }} />);
  await ask("First");
  await expect.element(retry).toBeVisible();
  online = true;
  await ask("Second");
  const questions = page.getByRole("article", { name: "You" });
  await expect.element(questions.first()).toHaveTextContent("FirstNo answer");
  await expect.element(page.getByText("No answer")).toBeVisible();
  await expect.element(questions.nth(1)).toHaveTextContent("Second");
  finish();
  await expect.element(page.getByText("About Second")).toBeVisible();
  await expect.element(page.getByText("No answer")).toBeVisible();
});

test("a failure stays in view for a reader who has scrolled up", async () => {
  const history: Message[] = Array.from({ length: 30 }, (_, i) => ({
    id: `old-${i}`,
    author: i % 2 ? "assistant" : "user",
    parts: [{ type: "text", text: `Message ${i}` }],
  }));
  let fail = quiet;
  const breaking: ChatStream = async function* () {
    yield "South";
    await new Promise((_, reject) => (fail = () => reject(new Error("offline"))));
  };
  await render(<Chat stream={breaking} defaultMessages={history} onError={quiet} />);
  await ask();
  await expect.element(page.getByText("South")).toBeVisible();
  const region = page.getByRole("region", { name: "Conversation" }).element();
  region.scrollTop = 0;
  await expect.element(page.getByRole("button", { name: "Jump to latest" })).toBeVisible();
  fail();
  const status = page.getByRole("status");
  await expect.element(status).toHaveTextContent("Reply failed. Try again.");
  await expect.poll(() => status.element().getBoundingClientRect().width).toBeGreaterThan(50);
  expect(outcome()!.getBoundingClientRect().top).toBeGreaterThan(region.getBoundingClientRect().bottom);
  await userEvent.click(page.getByRole("button", { name: "Jump to latest" }));
  await expect.poll(() => status.element().getBoundingClientRect().width).toBe(1);
  await expect.element(retry).toBeInViewport();
});

test("a separate transcript keeps focus when its Retry leaves", async () => {
  const messages: Message[] = [{ id: "one", author: "user", parts: [{ type: "text", text: "Depth?" }] }];
  function Split() {
    const [status, setStatus] = useState<ChatSession["status"]>("stopped");
    const start = () => setStatus("sending");
    return (
      <>
        <Transcript messages={messages} status={status} onRetry={start} />
        <Composer status={status} onSend={() => true} onStop={quiet} onRetry={start} />
      </>
    );
  }
  await render(<Split />);
  await expect.element(retry).toBeVisible();
  expect(page.getByRole("button", { name: "Retry" }).elements()).toHaveLength(1);
  (retry.element() as HTMLElement).focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(retry).not.toBeInTheDocument();
  await expect.element(page.getByRole("region", { name: "Conversation" })).toHaveFocus();
});

const asked: Message[] = [{ id: "one", author: "user", interrupted: true, parts: [{ type: "text", text: "Depth?" }] }];

test("an old turn cannot be repeated while a new question waits for the host", async () => {
  const answer = Promise.withResolvers<boolean>();
  const session: ChatSession = { messages: asked, status: "failed", error: new Error("offline") };
  await render(<Chat session={session} onSend={() => answer.promise} onStop={quiet} onRetry={quiet} />);
  await expect.element(retry).toBeVisible();
  await ask();
  await expect.element(page.getByText("Sending…")).toBeVisible();
  await expect.element(retry).not.toBeInTheDocument();
  await expect.element(page.getByText("Reply failed. Try again.")).not.toBeInTheDocument();
  await expect.element(page.getByText("Not answered")).toBeVisible();
  // Stopping the question brings the way to repeat the old turn back.
  await userEvent.click(page.getByRole("button", { name: "Stop" }));
  await expect.element(retry).toBeVisible();
});

test.for(["failed", "stopped"] as const)("a refused question says so after a %s turn", async (status) => {
  const onSend = vi.fn<(prompt: string) => boolean>(() => false);
  const onRetry = vi.fn<() => void>();
  const session: ChatSession = { messages: asked, status, ...(status === "failed" ? { error: "offline" } : {}) };
  const labels = { failed: (error: unknown) => (error ? "Connection lost" : "Not accepted") };
  await render(<Chat session={session} onSend={onSend} onStop={quiet} onRetry={onRetry} labels={labels} />);
  await ask();
  const words = page.getByRole("status");
  await expect.element(words).toHaveTextContent("Not accepted");
  expect(words.element().getBoundingClientRect().width).toBeGreaterThan(50);
  expect(outcome()!.textContent).toBe(status === "failed" ? "Connection lostRetry" : "StoppedRetry");
  // The question on screen is the new one, so Enter offers that one again.
  await expect.element(field).toHaveValue("Compare stations");
  await userEvent.click(field);
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => onSend.mock.calls).toEqual([["Compare stations"], ["Compare stations"]]);
  expect(onRetry).not.toHaveBeenCalled();
  await userEvent.keyboard("!");
  await expect.poll(() => words.element().getBoundingClientRect().width).toBe(1);
});

test("a second failure in a row is shown once", async () => {
  await render(<Chat stream={stream} onError={quiet} />);
  await ask();
  await expect.element(retry).toBeVisible();
  await ask("Compare depths");
  await expect.element(page.getByRole("article", { name: "You" }).nth(1)).toBeVisible();
  await expect.element(retry).toBeVisible();
  await expect.element(field).toHaveValue("Compare depths");
  expect(page.getByRole("status").element().getBoundingClientRect().width).toBe(1);
});
