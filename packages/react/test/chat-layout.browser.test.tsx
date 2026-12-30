import "../src/styles/styles.css";
import "../src/chat/styles.css";
import type { CSSProperties } from "react";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import { Chat, Transcript, type ChatStream, type Message } from "../src/chat/index.js";
import { render } from "./render.js";

const field = page.getByRole("textbox");
const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
const history: Message[] = Array.from({ length: 40 }, (_, i) => ({
  id: `old-${i}`,
  author: i % 2 ? "assistant" : "user",
  parts: [{ type: "text", text: `Message ${i}` }],
}));
/** Waits before each paragraph, so a test can measure in between. */
function paced(count: number) {
  const steps = Array.from({ length: count }, () => Promise.withResolvers<void>());
  const stream: ChatStream = async function* () {
    for (const [i, step] of steps.entries()) {
      await step.promise;
      yield `Paragraph ${i}\n\n`;
    }
  };
  return { stream, steps };
}

test.for(["inline", "fill"] as const)("Stop stays in place while a reply grows (%s)", async (layout) => {
  const { stream, steps } = paced(5);
  await render(
    <div style={{ blockSize: 600 }}>
      <Chat stream={stream} layout={layout} />
    </div>,
  );
  await userEvent.fill(field, "Compare stations");
  await userEvent.keyboard("{Enter}");
  const stop = page.getByRole("button", { name: "Stop" });
  await expect.element(stop).toBeVisible();
  const places = new Set([stop.element().getBoundingClientRect().top]);
  for (const [i, step] of steps.slice(0, -1).entries()) {
    step.resolve();
    await expect.element(page.getByRole("article").last()).toHaveTextContent(
      steps
        .slice(0, i + 1)
        .map((_, n) => `Paragraph ${n}`)
        .join(""),
    );
    places.add(stop.element().getBoundingClientRect().top);
  }
  steps.at(-1)!.resolve();
  await expect.element(page.getByRole("status")).toHaveTextContent("Reply complete");
  places.add(page.getByRole("button", { name: "Send" }).element().getBoundingClientRect().top);
  expect([...places]).toHaveLength(1);
});

test("a filling chat takes the height of its container and scrolls only the transcript", async () => {
  const { container } = await render(
    <div style={{ blockSize: 700, inlineSize: 320 }}>
      <Chat stream={paced(1).stream} layout="fill" defaultMessages={history} />
    </div>,
  );
  const outer = container.querySelector("div[style]")!.getBoundingClientRect();
  expect(outer.height).toBe(700);
  expect(box(".aq-chat").height).toBe(700);
  expect(box(".aq-compose").bottom).toBeCloseTo(outer.bottom, 0);
  expect(box(".aq-transcript").bottom).toBeCloseTo(box(".aq-compose").top - 24, 0);
  const transcript = document.querySelector(".aq-transcript")!;
  expect(transcript.scrollHeight).toBeGreaterThan(transcript.clientHeight + 100);
  expect(document.querySelector(".aq-chat")!.scrollWidth).toBe(320);
});

test("an empty chat keeps its natural height, and a variable sets the height once it has started", async () => {
  const show = (messages: Message[]) => (
    <div style={{ "--aq-chat-block-size": "300px" } as CSSProperties}>
      <Chat key={messages.length} stream={paced(1).stream} defaultMessages={messages} />
      <Transcript messages={messages} />
    </div>
  );
  const { rerender } = await render(show([]));
  const heights = () => [...document.querySelectorAll(".aq-transcript")].map((node) => node.clientHeight);
  expect(Math.max(...heights())).toBeLessThan(40);
  await rerender(show(history.slice(0, 1)));
  expect(heights()[0]).toBe(300);
  expect(heights()[1]).toBeLessThan(100);
  await rerender(show(history));
  expect(heights()).toEqual([300, 300]);
});

test("choosing a suggestion does not move the field", async () => {
  await render(<Chat stream={paced(1).stream} suggestions={["Summarize July", "Compare depths"]} />);
  const top = field.element().getBoundingClientRect().top;
  await userEvent.click(page.getByRole("button", { name: "Compare depths" }));
  await expect.element(field).toHaveValue("Compare depths");
  await expect.element(field).toHaveFocus();
  expect(field.element().getBoundingClientRect().top).toBe(top);
  await expect.element(page.getByRole("button", { name: "Summarize July" })).not.toBeInTheDocument();
  await userEvent.clear(field);
  await expect.element(page.getByRole("button", { name: "Summarize July" })).toBeVisible();
});
