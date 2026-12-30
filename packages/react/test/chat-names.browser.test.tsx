import { expect, test } from "vitest";
import { page } from "vitest/browser";

import { Chat, ChatMessage, Transcript, type Message } from "../src/chat/index.js";
import { render } from "./render.js";

const messages: Message[] = [
  { id: "question", author: "user", parts: [{ type: "text", text: "Welche Station liegt am tiefsten?" }] },
  { id: "answer", author: "assistant", parts: [{ type: "text", text: "South pier" }] },
];
const german = { user: "Sie", assistant: "Assistent" };
const headers = () => Array.from(document.querySelectorAll(".aq-turn > header"), (header) => header.textContent);
const stream = async function* () {};

test("speakers are named for assistive technology without a visible name", async () => {
  await render(<Transcript messages={messages} labels={german} />);
  await expect.element(page.getByRole("article", { name: "Sie", exact: true })).toBeVisible();
  await expect.element(page.getByRole("article", { name: "Assistent", exact: true })).toBeVisible();
  expect(headers()).toEqual([]);
});

test("a visible name is a choice of its own, with or without a translation", async () => {
  const { rerender } = await render(<Transcript showAuthor messages={messages} />);
  expect(headers()).toEqual(["You", "Assistant"]);
  await rerender(<Chat showAuthor stream={stream} defaultMessages={messages} labels={german} />);
  expect(headers()).toEqual(["Sie", "Assistent"]);
  await rerender(<ChatMessage showAuthor message={messages[1]!} labels={{ assistant: "Feldassistent" }} />);
  expect(headers()).toEqual(["Feldassistent"]);
  await expect.element(page.getByRole("article", { name: "Feldassistent", exact: true })).toBeVisible();
  await rerender(<ChatMessage message={messages[1]!} labels={{ assistant: "Feldassistent" }} />);
  expect(headers()).toEqual([]);
});
