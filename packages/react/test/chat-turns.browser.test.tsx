import "../src/styles/styles.css";
import "../src/chat/styles.css";
import { expect, test } from "vitest";
import { commands } from "vitest/browser";

import { Chat, ChatMessage, Transcript, type ChatPart, type Message } from "../src/chat/index.js";
import { render } from "./render.js";

const turn = (id: string, author: Message["author"], ...parts: ChatPart[]): Message => ({ id, author, parts });
const text = (value: string): ChatPart => ({ type: "text", text: value });
const messages = [
  turn("one", "user", text("Which station is deepest?")),
  turn("two", "assistant", text("South pier.")),
  turn("three", "user", text("And the shallowest?")),
  turn("four", "assistant", text("North Jetty.")),
];
const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
const style = (selector: string) => getComputedStyle(document.querySelector(selector)!);

test("a question sits closer to its answer than to the turn before it", async () => {
  await render(<Transcript messages={messages} />);
  const turns = [...document.querySelectorAll(".aq-turn")].map((node) => node.getBoundingClientRect());
  const gaps = turns.slice(1).map((next, i) => Math.round(next.top - turns[i]!.bottom));
  expect(gaps).toEqual([16, 32, 16]);
  // The first question starts at the top.
  expect(turns[0]!.top).toBe(box(".aq-transcript").top);
});

test("the composer stands apart from the last turn, and an empty chat from an answer", async () => {
  const stream = async function* () {
    yield "South pier.";
  };
  await render(<Chat stream={stream} />);
  expect(box(".aq-compose").top - box(".aq-transcript").bottom).toBeCloseTo(24, 0);
  expect(style(".aq-transcript p").color).toBe(style("output").color);
  expect(style(".aq-transcript p").color).not.toBe(style(".aq-chat").color);
});

test.for(["light", "dark"] as const)("the bubble of a question has an edge (%s)", async (appearance) => {
  await render(<Transcript messages={messages} />, { defaultAppearance: appearance });
  const bubble = style('[data-author="user"]');
  expect(bubble.borderTopWidth).toBe("1px");
  expect(bubble.borderTopColor).not.toBe(bubble.backgroundColor);
});

test("every state of a tool takes the same height", async () => {
  const tool = (status: "pending" | "success" | "failed" | "stopped", detail?: string): ChatPart => ({
    type: "tool",
    id: status,
    name: "Checking samples",
    status,
    ...(detail ? { detail } : {}),
  });
  const parts = [tool("pending"), tool("success"), tool("success", "18 samples"), tool("failed"), tool("stopped")];
  const { rerender } = await render(<ChatMessage message={turn("one", "assistant", parts[0]!)} />);
  const heights = [];
  for (const part of parts) {
    await rerender(<ChatMessage message={turn("one", "assistant", part)} />);
    heights.push(box(".aq-turn").height);
  }
  expect(heights).toEqual([28, 28, 28, 28, 28]);
});

test.for(["light", "dark"] as const)("a failed tool sets its name apart from the outcome (%s)", async (appearance) => {
  const failed: ChatPart = { type: "tool", name: "Read archive", status: "failed", detail: "Archive timed out." };
  const message = <ChatMessage message={turn("one", "assistant", failed)} />;
  const { rerender } = await render(message, { defaultAppearance: appearance });
  const [name, status, detail] = [style(".aq-tool bdi"), style(".aq-tool span"), style(".aq-turn p")];
  expect(name.color).toBe(style(".aq-turn").color);
  expect(status.color).not.toBe(name.color);
  expect(status.color).not.toBe(detail.color);
  expect(Number(name.fontWeight)).toBeGreaterThan(Number(status.fontWeight));
  expect(box(".aq-tool span").left - box(".aq-tool bdi").right).toBeCloseTo(8, 0);
  // The explanation is not louder than the name.
  expect(detail.fontSize).toBe("14px");
  expect(detail.color).not.toBe(name.color);
  expect(await commands.audit()).toEqual([]);
  await rerender(message, { defaultAppearance: appearance, direction: "rtl" });
  expect(box(".aq-tool bdi").left - box(".aq-tool span").right).toBeCloseTo(8, 0);
});
