import "../src/chat/styles.css";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import { Chat, Transcript, type ChatStream, type Message } from "../src/chat/index.js";
import { render } from "./render.js";

const question: Message = { id: "one", author: "user", parts: [{ type: "text", text: "Compare stations" }] };
const answer: Message = { id: "two", author: "assistant", parts: [{ type: "text", text: "South pier" }] };
const row = () => document.querySelector<HTMLElement>(".aq-pending");

test("a sent question is followed by a visible status until the reply is complete", async () => {
  const steps = [Promise.withResolvers<void>(), Promise.withResolvers<void>()] as const;
  const stream: ChatStream = async function* () {
    await steps[0].promise;
    yield "South pier";
    await steps[1].promise;
  };
  await render(<Chat stream={stream} />);
  await userEvent.fill(page.getByRole("textbox"), "Compare stations");
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => row()?.textContent).toBe("Waiting for a reply…");
  await expect.element(page.getByRole("status")).toHaveTextContent("Waiting for a reply…");
  const bubble = page.getByRole("article", { name: "You" }).element().getBoundingClientRect();
  const box = row()!.getBoundingClientRect();
  expect(box.top).toBeGreaterThan(bubble.bottom);
  expect(box.height).toBeGreaterThan(12);
  steps[0].resolve();
  await expect.poll(() => row()?.textContent).toBe("Reply in progress");
  await expect.element(page.getByText("South pier")).toBeVisible();
  steps[1].resolve();
  await expect.poll(row).toBeNull();
  await expect.element(page.getByRole("status")).toHaveTextContent("Reply complete");
});

test("the mark beside the status is an outline that stays still with reduced motion", async () => {
  await render(<Transcript messages={[question]} status="sending" labels={{ sending: "Antwort folgt" }} />);
  await expect.element(page.getByText("Antwort folgt")).toBeVisible();
  const mark = getComputedStyle(row()!, "::before");
  expect(mark.animationName).toBe("none");
  // Forced colors keep a border and drop a background.
  expect(mark.borderTopWidth).toBe("4px");
  expect(mark.borderTopStyle).toBe("solid");
});

test("details about a reply wait until it has settled", async () => {
  const renderMeta = (message: Message) => `Details ${message.id}`;
  const later: Message[] = [
    { ...question, id: "three" },
    { ...answer, id: "four" },
  ];
  const messages = [question, answer, ...later];
  const { rerender } = await render(<Transcript messages={messages} status="streaming" renderMeta={renderMeta} />);
  const footers = () => [...document.querySelectorAll(".aq-turn footer")].map((node) => node.textContent);
  expect(footers()).toEqual(["Details one", "Details two", "Details three"]);
  await rerender(<Transcript messages={messages} status="complete" renderMeta={renderMeta} />);
  expect(footers()).toHaveLength(4);
  // While a question waits, the last reply belongs to an earlier turn.
  await rerender(<Transcript messages={messages.slice(0, 2)} status="sending" renderMeta={renderMeta} />);
  expect(footers()).toEqual(["Details one", "Details two"]);
});
