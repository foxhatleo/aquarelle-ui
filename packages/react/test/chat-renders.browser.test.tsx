import { useCallback, useState } from "react";
import { beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import { Chat, useChatSession, type ChatStream, type Message } from "../src/chat/index.js";
import { render } from "./render.js";

const history: Message[] = [
  { id: "question", author: "user", parts: [{ type: "text", text: "Which station is deepest?" }] },
  { id: "answer", author: "assistant", parts: [{ type: "text", text: "South pier" }], interrupted: true },
];
const rendered = new Set<string>();
const show = (message: Message) => {
  rendered.add(message.id);
  return undefined;
};
let release = () => {};
const stream: ChatStream = async function* () {
  yield "First";
  await new Promise<void>((resolve) => (release = resolve));
  yield ", second";
};
beforeEach(() => rendered.clear());
async function ask() {
  await userEvent.fill(page.getByRole("textbox"), "Compare stations");
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByText("First")).toBeVisible();
}

test("finished messages stay as they are while a reply streams, even with labels written inline", async () => {
  function Conversation() {
    const actions = useChatSession(stream, history);
    const renderPart = useCallback((_: unknown, message: Message) => show(message), []);
    return (
      <Chat
        {...actions}
        renderPart={renderPart}
        labels={{
          assistant: "Field assistant",
          tools: { pending: "Working" },
        }}
      />
    );
  }
  await render(<Conversation />);
  expect([...rendered]).toEqual(["question", "answer"]);
  await ask();
  rendered.clear();
  release();
  await expect.element(page.getByText("First, second")).toBeVisible();
  expect(rendered.size).toBe(1);
  expect(rendered).not.toContain("question");
  expect(rendered).not.toContain("answer");
});

test("old messages follow a changed language and permission while a reply streams", async () => {
  function Conversation() {
    const actions = useChatSession(stream, history);
    const [german, setGerman] = useState(false);
    const [editor, setEditor] = useState(false);
    return (
      <>
        <button onClick={() => setGerman(true)}>Deutsch</button>
        <button onClick={() => setEditor(true)}>Sign in</button>
        <Chat
          {...actions}
          labels={german ? { interrupted: "Antwort unterbrochen", assistant: "Assistent" } : {}}
          renderPart={(part) => (part.type === "text" && german ? `Übersetzt: ${part.text}` : undefined)}
          renderMeta={(message) => editor && message.author === "user" && <button>Edit question</button>}
        />
      </>
    );
  }
  await render(<Conversation />);
  await ask();
  await expect.element(page.getByText("Reply interrupted")).toBeVisible();
  await expect.element(page.getByRole("button", { name: "Edit question" })).not.toBeInTheDocument();
  await userEvent.click(page.getByRole("button", { name: "Deutsch" }));
  await expect.element(page.getByText("Übersetzt: Which station is deepest?")).toBeVisible();
  await expect.element(page.getByText("Antwort unterbrochen")).toBeVisible();
  await expect.element(page.getByRole("article", { name: "Assistent" }).first()).toBeVisible();
  await userEvent.click(page.getByRole("button", { name: "Sign in" }));
  await expect.element(page.getByRole("button", { name: "Edit question" }).first()).toBeVisible();
  release();
  await expect.element(page.getByText("Übersetzt: First, second")).toBeVisible();
});
