import { useState } from "react";
import { beforeEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { Chat, Composer, type ChatStatus, type ChatStream } from "../src/chat/index.js";
import { render } from "./render.js";

const field = page.getByRole("textbox");
const stop = page.getByRole("button", { name: "Stop" });
const send = page.getByRole("button", { name: "Send" });
const questions = page.getByRole("article", { name: "You" });
const quiet = () => {};
const prompts: string[] = [];
beforeEach(() => void (prompts.length = 0));
/** Replies with `text` and then waits until the reader stops it. */
const open = (text?: string): ChatStream =>
  async function* ({ prompt, signal }) {
    prompts.push(prompt);
    if (text) yield text;
    await new Promise<void>((resolve) => signal.addEventListener("abort", () => resolve()));
  };
async function ask(text: string) {
  await userEvent.fill(field, text);
  await userEvent.keyboard("{Enter}");
}

test("after stopping a reply that had started, the next question starts in an empty field", async () => {
  await render(<Chat stream={open("Warmer by 1.4 °C")} />);
  await ask("Summarize July");
  await expect.element(page.getByText("Warmer by 1.4 °C")).toBeVisible();
  await userEvent.click(stop);
  await expect.element(page.getByRole("button", { name: "Retry" })).toBeVisible();
  await expect.element(field).toHaveFocus();
  await userEvent.keyboard("What about June?");
  await expect.element(field).toHaveValue("What about June?");
});

test("text restored by stopping an unanswered question is replaced by typing", async () => {
  await render(<Chat stream={open()} />);
  await ask("Summarize July");
  await userEvent.click(stop);
  await expect.element(field).toHaveValue("Summarize July");
  await expect.element(field).toHaveFocus();
  await userEvent.keyboard("What about June?");
  await expect.element(field).toHaveValue("What about June?");
});

test("stopping leaves a newer draft and its caret alone", async () => {
  await render(<Chat stream={open()} />);
  await ask("Summarize July");
  await userEvent.fill(field, "And June");
  await userEvent.click(stop);
  await userEvent.keyboard("?");
  await expect.element(field).toHaveValue("And June?");
});

test("Enter and Send repeat a failed question without asking it twice", async () => {
  const failing: ChatStream = ({ prompt }) => {
    prompts.push(prompt);
    throw new Error("offline");
  };
  const { rerender } = await render(<Chat stream={failing} onError={quiet} />);
  await ask("Compare depths");
  await expect.element(field).toHaveValue("Compare depths");
  await expect.element(send).toHaveAttribute("aria-disabled", "false");
  await expect.element(field).not.toHaveAccessibleDescription();
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => prompts).toHaveLength(2);
  await expect.element(questions).toHaveLength(1);
  await rerender(<Chat stream={open("12 m")} onError={quiet} />);
  await userEvent.click(send);
  await expect.element(page.getByText("12 m")).toBeVisible();
  await expect.element(questions).toHaveLength(1);
  await expect.element(field).toHaveValue("");
  expect(prompts).toEqual(["Compare depths", "Compare depths", "Compare depths"]);
});

test("a host that owns the session is asked to retry the same question and to send a changed one", async () => {
  const onSend = vi.fn<(prompt: string) => boolean>(() => true);
  const onRetry = vi.fn<() => void>();
  function Host() {
    const [status, setStatus] = useState<ChatStatus>("idle");
    return (
      <Composer
        status={status}
        onSend={(prompt) => {
          setStatus("failed");
          return onSend(prompt);
        }}
        onStop={quiet}
        onRetry={onRetry}
      />
    );
  }
  await render(<Host />);
  await ask("Depth");
  await expect.element(field).toHaveValue("Depth");
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => onRetry.mock.calls).toHaveLength(1);
  expect(onSend).toHaveBeenCalledTimes(1);
  await ask("Depth at noon");
  await expect.poll(() => onSend.mock.lastCall).toEqual(["Depth at noon"]);
  expect(onRetry).toHaveBeenCalledTimes(1);
});
