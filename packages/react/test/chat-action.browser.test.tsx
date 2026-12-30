import "../src/chat/styles.css";
import { beforeEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { Chat, Composer, type ChatStream } from "../src/chat/index.js";
import { render } from "./render.js";

const field = page.getByRole("textbox");
const stop = page.getByRole("button", { name: "Stop" });
const send = page.getByRole("button", { name: "Send" });
const status = page.getByRole("status");
let finish = () => {};
let runs = 0;
const stream: ChatStream = async function* ({ signal }) {
  runs++;
  yield "South pier";
  await new Promise<void>((resolve) => {
    finish = resolve;
    signal.addEventListener("abort", () => resolve());
  });
};
beforeEach(() => {
  runs = 0;
});
const width = () => status.element().getBoundingClientRect().width;

test("focus on Stop becomes focus on Send when the reply finishes by itself", async () => {
  await render(<Chat stream={stream} />);
  await userEvent.fill(field, "Compare stations");
  await userEvent.keyboard("{Enter}");
  await expect.element(stop).toBeVisible();
  (stop.element() as HTMLElement).focus();
  finish();
  await expect.element(send).toHaveFocus();
});

test("a double click sends once, and a click soon after stops", async () => {
  await render(<Chat stream={stream} />);
  await userEvent.fill(field, "Compare stations");
  await userEvent.dblClick(send);
  await expect.element(stop).toBeVisible();
  await expect.element(status).toHaveTextContent("Reply in progress");
  const button = stop.element();
  await expect
    .poll(() => {
      // Browsers still count this as part of the double click for a while.
      button.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 3 }));
      return status.element().textContent;
    })
    .toBe("Stopped");
  expect(runs).toBe(1);
});

test("a request that nobody acknowledges can be stopped", async () => {
  const answer = Promise.withResolvers<boolean>();
  const onStop = vi.fn<() => void>();
  await render(<Composer status="idle" onSend={() => answer.promise} onStop={onStop} onRetry={() => {}} />);
  await userEvent.fill(field, "Compare stations");
  await userEvent.keyboard("{Enter}");
  await expect.element(field).toHaveAttribute("readonly");
  await expect.element(status).toHaveTextContent("Sending…");
  expect(width()).toBeGreaterThan(40);
  await userEvent.click(stop);
  expect(onStop).toHaveBeenCalledTimes(1);
  await expect.element(field).not.toHaveAttribute("readonly");
  await expect.element(send).toHaveAttribute("aria-disabled", "false");
  await userEvent.fill(field, "Compare depths");
  answer.resolve(true);
  await answer.promise;
  await expect.element(field).toHaveValue("Compare depths");
  await expect.element(status).toHaveTextContent("");
});

test("Enter during a reply explains what to do and keeps the draft", async () => {
  await render(<Chat stream={stream} />);
  await userEvent.fill(field, "Compare stations");
  await userEvent.keyboard("{Enter}");
  await expect.element(status).toHaveTextContent("Reply in progress");
  expect(width()).toBeLessThan(2);
  const place = field.element().getBoundingClientRect().top;
  await userEvent.fill(field, "And in August?");
  await userEvent.keyboard("{Enter}");
  await expect.element(status).toHaveTextContent("Wait for the reply to finish, or stop it.");
  expect(width()).toBeGreaterThan(100);
  // The words keep a visible distance from the filled button.
  const gap = stop.element().getBoundingClientRect().left - status.element().getBoundingClientRect().right;
  expect(Math.round(gap * 100) / 100).toBeGreaterThanOrEqual(8);
  // It shares the row of the button instead of pushing the field away.
  expect(field.element().getBoundingClientRect().top).toBe(place);
  await expect.element(field).toHaveValue("And in August?");
  await userEvent.keyboard("!");
  await expect.element(status).toHaveTextContent("Reply in progress");
  await userEvent.keyboard("{Enter}");
  await expect.element(status).toHaveTextContent("Wait for the reply to finish, or stop it.");
  finish();
  await expect.element(status).toHaveTextContent("Reply complete");
  await expect.element(field).toHaveValue("And in August?!");
  expect(runs).toBe(1);
});
