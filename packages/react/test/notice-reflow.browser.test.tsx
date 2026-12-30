import { expect, onTestFinished, test } from "vitest";
import { page } from "vitest/browser";

import "../src/styles/styles.css";
import "../src/feedback/styles.css";
import { NotificationQueue, type Notice } from "../src/feedback/index.js";
import { Group, Popover, Stack } from "../src/index.js";
import { render } from "./render.js";

const run = () => {};
const undo: Notice = { id: "undo", message: "Field note archived.", tone: "neutral", action: { label: "Undo", run } };
const long: Notice = {
  id: "long",
  message: "潮位記録の送信に失敗しました。通信が回復してからもう一度お試しください。",
  tone: "danger",
  action: { label: "Berechtigungen widerrufen", run },
};
const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
const parts = () => ({
  row: box("ol > li"),
  message: box("[data-aq-message]"),
  action: box("ol .aq-button"),
  close: box("[data-aq-dismiss]"),
});
/** Double the text the way a browser setting does. */
function doubleText() {
  document.documentElement.style.fontSize = "32px";
  onTestFinished(() => void document.documentElement.style.removeProperty("font-size"));
}

for (const dir of ["ltr", "rtl"] as const)
  for (const placement of ["inline", "bottom-end"] as const)
    test(`a notice placed ${placement} keeps its message readable with doubled text in ${dir}`, async () => {
      const { innerWidth, innerHeight } = window;
      onTestFinished(() => page.viewport(innerWidth, innerHeight));
      await page.viewport(375, 800);
      doubleText();
      document.documentElement.dir = dir;
      onTestFinished(() => document.documentElement.removeAttribute("dir"));
      await render(<NotificationQueue defaultItems={[long]} placement={placement} />);
      await expect.element(page.getByRole("listitem")).toBeVisible();
      const { row, message, action, close } = parts();
      expect(box("ol .aq-status").width).toBeGreaterThan(row.width * 0.6);
      expect(action.top).toBeGreaterThanOrEqual(message.bottom);
      // Its label starts where the message does. The button has 12px beside it at this size.
      const start = dir === "ltr" ? action.left - message.left : message.right - action.right;
      expect(start).toBeCloseTo(-12, 0);
      expect(close.top).toBeLessThan(message.bottom);
      const end = dir === "ltr" ? row.right - close.right : close.left - row.left;
      expect(end).toBeLessThan(20);
      expect(document.querySelector("ol")!.scrollWidth).toBeLessThanOrEqual(document.querySelector("ol")!.clientWidth);
    });

test("a short action stays beside its message at the usual text size", async () => {
  await render(
    <div style={{ inlineSize: 290 }}>
      <NotificationQueue defaultItems={[undo]} />
    </div>,
  );
  const { message, action, close } = parts();
  expect(Math.abs(action.top + action.height / 2 - (close.top + close.height / 2))).toBeLessThan(2);
  expect(message.right).toBeLessThanOrEqual(action.left);
});

test("an empty inline queue leaves no gap in a stack", async () => {
  const view = (items: Notice[]) => (
    <Stack gap="sm">
      <NotificationQueue items={items} />
      <button>Archive</button>
    </Stack>
  );
  const { container, rerender } = await render(view([]));
  const offset = () =>
    page.getByRole("button", { name: "Archive" }).element().getBoundingClientRect().top -
    container.getBoundingClientRect().top;
  expect(offset()).toBe(0);
  await rerender(view([undo]));
  expect(offset()).toBeGreaterThan(box("ol").height);
  await rerender(view([]));
  expect(offset()).toBe(0);
});

test("a queue in a row of controls keeps its width", async () => {
  await render(
    <Group>
      <button>Archive</button>
      <NotificationQueue defaultItems={[undo]} />
    </Group>,
  );
  expect(box("ol > li").width).toBeGreaterThan(200);
});

test("a queue in a popover or another parent that fits its content stays readable", async () => {
  const { rerender } = await render(
    <Popover defaultOpened>
      <Popover.Target>
        <button>Notifications</button>
      </Popover.Target>
      <Popover.Dropdown>
        <NotificationQueue defaultItems={[undo]} />
      </Popover.Dropdown>
    </Popover>,
  );
  await expect.element(page.getByRole("listitem")).toBeVisible();
  expect(box("[data-aq-message]").width).toBeGreaterThan(100);
  for (const items of [[undo], [long]]) {
    await rerender(
      <div key={items[0]!.id} style={{ inlineSize: "fit-content", maxInlineSize: 300 }}>
        <NotificationQueue defaultItems={items} />
      </div>,
    );
    expect(box("[data-aq-message]").width).toBeGreaterThan(100);
    expect(box("ol").width).toBeLessThanOrEqual(300);
  }
});

test("a queue does not widen a narrow grid", async () => {
  await render(
    <div style={{ display: "grid", inlineSize: 180 }}>
      <NotificationQueue defaultItems={[long]} />
    </div>,
  );
  expect(box("ol").width).toBeLessThanOrEqual(180);
  expect(document.querySelector("ol")!.scrollWidth).toBeLessThanOrEqual(180);
});
