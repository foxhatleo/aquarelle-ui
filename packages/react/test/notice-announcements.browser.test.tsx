import { createRef } from "react";
import { expect, onTestFinished, test, vi } from "vitest";
import { commands, page, userEvent } from "vitest/browser";

import { NotificationQueue, type Notice, type NotificationHandle } from "../src/feedback/index.js";
import { render } from "./render.js";

const queue = createRef<NotificationHandle>();
const push = (...notices: Notice[]) => notices.forEach((notice) => queue.current!.push(notice));
const saved: Notice = { id: "saved", message: "Notes saved", tone: "success" };
const undo = { label: "Undo", run: () => {} };

/** Everything a live region has been given, in order. A region reads what is added to it. */
function listen() {
  const heard: string[] = [];
  const live = "[aria-live], [role=status], [role=alert], output";
  const watcher = new MutationObserver((changes) => {
    for (const { target, addedNodes } of changes) {
      const region = target instanceof Element && target.closest(live);
      if (!region) continue;
      const role = region.getAttribute("role") ?? (region.matches("output") ? "status" : "list");
      // An atomic region is read again as a whole. Both kinds are atomic unless they say otherwise.
      const whole = role !== "list" && region.getAttribute("aria-atomic") !== "false";
      for (const node of whole && addedNodes.length ? [region] : addedNodes) heard.push(role + ": " + node.textContent);
    }
  });
  watcher.observe(document.body, { subtree: true, childList: true });
  onTestFinished(() => watcher.disconnect());
  return heard;
}

test("each notice is announced once, with its tone and without its buttons", async () => {
  await render(<NotificationQueue handleRef={queue} defaultItems={[{ ...saved, id: "first" }]} />);
  const heard = listen();
  push({ ...saved, action: undo }, { id: "b", message: <em>Two readings</em>, tone: "neutral" });
  await expect.poll(() => heard).toEqual(["status: Success Notes saved", "status: Two readings"]);
  push({ id: "c", message: "Upload failed", tone: "danger", action: undo });
  await expect.poll(() => heard.slice(2)).toEqual(["alert: Error Upload failed"]);
  expect(await commands.audit()).toEqual([]);
});

test("the same words are announced again when they are pushed again", async () => {
  await render(<NotificationQueue handleRef={queue} />);
  const heard = listen();
  push(saved);
  await expect.poll(() => heard).toHaveLength(1);
  push({ ...saved });
  await expect.poll(() => heard).toEqual(["status: Success Notes saved", "status: Success Notes saved"]);
});

test("a list built during render is announced only when its words change", async () => {
  const show = (message: string) => <NotificationQueue items={[{ ...saved, message }]} />;
  const { rerender } = await render(show("One saved"));
  const heard = listen();
  await rerender(show("One saved"));
  await rerender(show("Two saved"));
  await rerender(show("Two saved"));
  expect(heard).toEqual(["status: Success Two saved"]);
});

test("emptying the list is announced", async () => {
  await render(<NotificationQueue defaultItems={[saved]} />);
  const heard = listen();
  (page.getByRole("button", { name: "Dismiss Notes saved" }).element() as HTMLElement).focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => heard).toEqual(["status: No notifications"]);
});

test("announcements do not stay on the page to be read twice", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  onTestFinished(() => void vi.useRealTimers());
  await render(<NotificationQueue handleRef={queue} />);
  push(saved);
  const status = page.getByRole("status");
  await expect.element(status).toHaveTextContent("Success Notes saved");
  vi.advanceTimersByTime(5000);
  await expect.element(status).toBeEmptyDOMElement();
  await expect.element(page.getByRole("listitem")).toBeVisible();
});

test("each notice names its tone in the language of the provider or the queue", async () => {
  const items: Notice[] = [saved, { id: "b", message: "Offline", tone: "danger" }];
  const labels = { notificationQueue: { tones: { success: "Erledigt", danger: "Fehler" } } };
  await render(<NotificationQueue items={items} labels={{ tones: { danger: "Problem" } }} />, { labels });
  const rows = Array.from(document.querySelectorAll("li"), (row) => row.textContent);
  expect(rows).toEqual(["Erledigt Notes saved", "Problem Offline"]);
});
