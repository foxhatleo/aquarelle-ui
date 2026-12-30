import "../src/styles/styles.css";
import "../src/chat/styles.css";
import type { ReactNode } from "react";
import { expect, test } from "vitest";
import { commands, page, userEvent } from "vitest/browser";

import { Composer, type ComposerProps } from "../src/chat/index.js";
import { ActionIcon, Button, NativeSelect } from "../src/index.js";
import { render } from "./render.js";

const field = page.getByRole("textbox");
const send = page.getByRole("button", { name: "Send" });
interface Setup {
  status?: ComposerProps["status"];
  defaultDraft?: string;
  controls?: ReactNode;
  onSend?: ComposerProps["onSend"];
}
const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
const middle = ({ top, bottom }: DOMRect) => (top + bottom) / 2;
const inside = ({ status = "idle", onSend = () => true, ...props }: Setup, inlineSize = 400) => (
  <div style={{ inlineSize }}>
    <Composer {...props} status={status} onSend={onSend} onStop={() => {}} onRetry={() => {}} />
  </div>
);
function apart() {
  const [text, button] = [field.element().getBoundingClientRect(), send.element().getBoundingClientRect()];
  return Math.max(button.left - text.right, text.left - button.right);
}

test("without controls the box is one line high, and the button stands evenly in its corner", async () => {
  await render(inside({}));
  const [prompt, button] = [box(".aq-prompt"), send.element().getBoundingClientRect()];
  expect(prompt.height).toBe(44);
  expect(button).toMatchObject({ width: 28, height: 28 });
  expect(button.top - prompt.top).toBe(8);
  expect(prompt.bottom - button.bottom).toBe(8);
  expect(prompt.right - button.right).toBe(8);
  expect(middle(button)).toBeCloseTo(middle(field.element().getBoundingClientRect()), 0);
  expect(getComputedStyle(field.element()).fontSize).toBe("16px");
  expect(apart()).toBeGreaterThanOrEqual(0);
  // The field fills the box, so a click close to its edge reaches the text as well.
  expect(document.elementFromPoint(prompt.left + 3, middle(prompt))).toBe(field.element());
  expect(document.elementFromPoint(prompt.left + 99, prompt.top + 3)).toBe(field.element());
  expect(await commands.audit()).toEqual([]);
});

test.for(["ltr", "rtl"] as const)("beside several lines the button stays at the bottom (%s)", async (direction) => {
  await render(inside({ defaultDraft: "one\ntwo\nthree" }, 288), { direction });
  const [text, button] = [field.element().getBoundingClientRect(), send.element().getBoundingClientRect()];
  expect(text.height).toBeGreaterThan(70);
  expect(box(".aq-prompt").bottom - button.bottom).toBe(8);
  expect(apart()).toBeGreaterThanOrEqual(0);
  const prompt = document.querySelector(".aq-prompt")!;
  expect(prompt.scrollWidth).toBeLessThanOrEqual(prompt.clientWidth);
});

test.for(["ltr", "rtl"] as const)("controls have a low row of their own below the text (%s)", async (direction) => {
  const controls = (
    <>
      <ActionIcon size="xs" variant="subtle" aria-label="Attach files">
        <svg width="16" height="16" />
      </ActionIcon>
      <NativeSelect size="xs" variant="unstyled" aria-label="Model" data={["Atlas"]} />
      <Button size="xs">Options</Button>
    </>
  );
  await render(inside({ controls }), { direction });
  const [prompt, row, text] = [box(".aq-prompt"), box(".aq-composer-actions"), field.element().getBoundingClientRect()];
  const button = send.element().getBoundingClientRect();
  expect(row.top).toBeCloseTo(text.bottom, 1);
  // One line of text and one of controls, with 8px around them and 4px in between.
  expect(prompt.height).toBeLessThanOrEqual(76);
  expect(prompt.bottom - button.bottom).toBe(8);
  const inline = ({ left, right }: DOMRect) => (direction === "ltr" ? prompt.right - right : left - prompt.left);
  expect(inline(button)).toBe(8);
  const parts = [...document.querySelectorAll(".aq-composer-actions :is(button, select)")];
  expect(parts).toHaveLength(4);
  for (const part of parts) expect(part.getBoundingClientRect().height).toBe(28);
  for (const part of parts.slice(1, 3)) expect(getComputedStyle(part).fontSize).toBe("14px");
  // The first icon stands below the start of the text.
  const padding = parseFloat(getComputedStyle(field.element()).paddingInlineStart);
  const icon = box(".aq-composer-actions svg");
  if (direction === "ltr") expect(icon.left).toBeCloseTo(text.left + padding, 0);
  else expect(icon.right).toBeCloseTo(text.right - padding, 0);
});

test("a short status moves neither the button nor the edge of the box", async () => {
  await render(inside({ onSend: () => new Promise<boolean>(() => {}) }));
  await userEvent.fill(field, "Compare stations");
  const [height, place] = [box(".aq-prompt").height, send.element().getBoundingClientRect().top];
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByText("Sending…")).toBeVisible();
  expect(box(".aq-prompt").height).toBe(height);
  expect(page.getByRole("button", { name: "Stop" }).element().getBoundingClientRect().top).toBe(place);
});

test("text and a long status both stay readable in a narrow panel", async () => {
  const text = "Compare the stations along the whole shore, please";
  await render(inside({ status: "streaming", defaultDraft: text }, 288));
  await userEvent.click(field);
  await userEvent.keyboard("{Enter}");
  const status = page.getByRole("status");
  await expect.element(status).toHaveTextContent("Wait for the reply to finish, or stop it.");
  const input = field.element();
  expect(input.getBoundingClientRect().width).toBeGreaterThan(200);
  expect(input.scrollHeight).toBeLessThanOrEqual(input.clientHeight + 1);
  const words = status.element().getBoundingClientRect();
  expect(words.top).toBeGreaterThanOrEqual(input.getBoundingClientRect().bottom);
  // The button stays in the row of the words about it.
  const button = box(".aq-action");
  expect(button.top).toBeLessThan(words.bottom);
  expect(button.bottom).toBeGreaterThan(words.top);
  const prompt = document.querySelector(".aq-prompt")!;
  expect(prompt.scrollWidth).toBeLessThanOrEqual(prompt.clientWidth);
});
