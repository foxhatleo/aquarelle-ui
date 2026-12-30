import "../src/styles/styles.css";
import "../src/chat/styles.css";
import { expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { Chat, Composer, type ComposerProps } from "../src/chat/index.js";
import { render, serve } from "./render.js";

const field = page.getByRole("textbox");
const onSend = vi.fn<ComposerProps["onSend"]>(() => true);
const base: ComposerProps = { status: "idle", onSend, onStop: () => {}, onRetry: () => {} };
/** Answer the question about a touch screen as a phone does. */
function touch() {
  onSend.mockClear();
  const original = window.matchMedia.bind(window);
  const query = vi.spyOn(window, "matchMedia").mockImplementation((text) => {
    const list = original(text);
    if (text.includes("pointer: coarse")) Object.defineProperty(list, "matches", { value: true });
    return list;
  });
  onTestFinished(() => query.mockRestore());
}

test("Enter adds a line on a touch screen, and the button sends", async () => {
  touch();
  await render(<Composer {...base} />);
  await expect.element(field).toHaveAttribute("enterkeyhint", "enter");
  await userEvent.click(field);
  await userEvent.keyboard("one{Enter}two");
  await expect.element(field).toHaveValue("one\ntwo");
  expect(onSend).not.toHaveBeenCalled();
  await userEvent.click(page.getByRole("button", { name: "Send" }));
  expect(onSend).toHaveBeenCalledExactlyOnceWith("one\ntwo");
});

test("a keyboard attached to a touch screen can send", async () => {
  touch();
  await render(<Composer {...base} />);
  for (const key of ["{Control>}{Enter}{/Control}", "{Meta>}{Enter}{/Meta}"]) {
    await userEvent.fill(field, "Compare");
    await userEvent.keyboard(key);
    await expect.element(field).toHaveValue("");
  }
  expect(onSend.mock.calls).toEqual([["Compare"], ["Compare"]]);
});

test("submitKey decides on every device", async () => {
  onSend.mockClear();
  const { rerender } = await render(<Composer {...base} submitKey="mod+enter" />);
  await expect.element(field).toHaveAttribute("enterkeyhint", "enter");
  await userEvent.click(field);
  await userEvent.keyboard("one{Enter}two");
  await expect.element(field).toHaveValue("one\ntwo");
  expect(onSend).not.toHaveBeenCalled();
  touch();
  await rerender(<Composer key="touch" {...base} submitKey="enter" />);
  await expect.element(field).toHaveAttribute("enterkeyhint", "send");
  await userEvent.click(field);
  await userEvent.keyboard("one{Enter}");
  expect(onSend).toHaveBeenCalledExactlyOnceWith("one");
});

test("with a mouse Enter sends and its key says so", async () => {
  onSend.mockClear();
  await render(
    <Chat session={{ messages: [], status: "idle" }} onSend={onSend} onStop={() => {}} onRetry={() => {}} />,
  );
  await expect.element(field).toHaveAttribute("enterkeyhint", "send");
  await userEvent.click(field);
  await userEvent.keyboard("one{Shift>}{Enter}{/Shift}two{Enter}");
  expect(onSend).toHaveBeenCalledExactlyOnceWith("one\ntwo");
});

test("server markup matches on a touch screen", async () => {
  touch();
  const { hydrate } = await serve(<Composer {...base} />);
  const problems = await hydrate();
  await expect.element(field).toHaveAttribute("enterkeyhint", "enter");
  expect(problems()).toEqual([]);
});
