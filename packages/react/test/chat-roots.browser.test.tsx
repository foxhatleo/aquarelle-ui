import { useState } from "react";
import { expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { Chat, ChatMessage, Composer, Transcript, useChatSession, type Message } from "../src/chat/index.js";
import { render } from "./render.js";

const reply: Message = { id: "answer", author: "assistant", parts: [{ type: "text", text: "South pier" }] };

test("nothing of a session that is spread on the parts of a chat reaches the page", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  onTestFinished(() => log.mockRestore());
  function Conversation() {
    const actions = useChatSession(async function* () {}, [reply]);
    return (
      <>
        <Chat {...actions} data-testid="chat" />
        <Transcript {...actions} {...actions.session} data-testid="history" />
        <Composer {...actions} {...actions.session} data-testid="compose" />
      </>
    );
  }
  await render(<Conversation />);
  const attributes = (id: string) =>
    Array.from(page.getByTestId(id).element().attributes, ({ name }) => name).toSorted();
  expect(attributes("chat")).toEqual(["class", "data-layout", "data-testid"]);
  expect(attributes("history")).toEqual(["class", "data-testid"]);
  expect(attributes("compose")).toEqual(["class", "data-testid"]);
  expect(log.mock.calls).toEqual([]);
});

test("the attributes of a chat stay on its outer element and leave the message field alone", async () => {
  await render(<Chat stream={async function* () {}} id="help" aria-label="Station help" className="wide" />);
  const chat = page.getByRole("region", { name: "Station help" });
  await expect.element(chat).toHaveClass("aq-chat", "wide");
  await expect.element(page.getByRole("region", { name: "Conversation" })).toBeVisible();
  await expect.element(page.getByRole("textbox")).toHaveAccessibleName("Message");
  expect(document.querySelectorAll(".wide, #help")).toHaveLength(1);
});

test("a message renders again only when what it was given changes", async () => {
  const drawn = vi.fn(() => undefined);
  function List() {
    const [step, next] = useState(0);
    return (
      <>
        <button onClick={() => next(step + 1)}>Next</button>
        <ChatMessage message={reply} renderPart={drawn} data-step={step > 1 ? "late" : "early"} />
      </>
    );
  }
  await render(<List />);
  drawn.mockClear();
  await userEvent.click(page.getByRole("button", { name: "Next" }));
  await expect.element(page.getByRole("article")).toHaveAttribute("data-step", "early");
  expect(drawn).not.toHaveBeenCalled();
  await userEvent.click(page.getByRole("button", { name: "Next" }));
  await expect.element(page.getByRole("article")).toHaveAttribute("data-step", "late");
});
