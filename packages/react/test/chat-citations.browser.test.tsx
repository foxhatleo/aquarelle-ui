import "../src/chat/styles.css";
import { expect, test } from "vitest";
import { commands, page } from "vitest/browser";

import { ChatMessage, type ChatPart, type Message } from "../src/chat/index.js";
import { render } from "./render.js";

const reply = (...parts: ChatPart[]): Message => ({ id: "answer", author: "assistant", parts });
const log: ChatPart = { type: "citation", title: "Station log", href: "https://www.example.org/log?day=2" };

test("a cited site opens in a new tab, says so and shows where it leads", async () => {
  const { rerender } = await render(<ChatMessage message={reply(log)} />);
  const link = page.getByRole("link");
  await expect.element(link).toHaveAccessibleName("Station log Opens in a new tab");
  await expect.element(link).toHaveAttribute("target", "_blank");
  await expect.element(link).toHaveAttribute("rel", "noopener noreferrer");
  await expect.element(page.getByText("example.org", { exact: true })).toBeVisible();
  await rerender(<ChatMessage message={reply(log)} labels={{ newTab: "Öffnet in neuem Tab" }} />);
  await expect.element(link).toHaveAccessibleName("Station log Öffnet in neuem Tab");
  expect(await commands.audit()).toEqual([]);
});

test("the site shown is the one the link opens", async () => {
  await render(<ChatMessage message={reply({ ...log, href: "https://example.org@other.example/log" })} />);
  await expect.element(page.getByText("other.example", { exact: true })).toBeVisible();
});

test("the external mark stays beside the last word at every width", async () => {
  const { container } = await render(<ChatMessage message={reply(log)} />);
  const link = page.getByRole("link").element();
  const last = document.createRange();
  last.setStart(link.firstChild!, "Station ".length);
  last.setEnd(link.firstChild!, "Station log".length);
  for (let width = 60; width <= 200; width++) {
    container.style.width = `${width}px`;
    const [word, mark] = [last.getBoundingClientRect(), link.querySelector("svg")!.getBoundingClientRect()];
    expect(mark.top, `${width}px`).toBeLessThan(word.bottom);
    expect(mark.left - word.right, `${width}px`).toBeGreaterThan(1);
    expect(mark.left - word.right, `${width}px`).toBeLessThan(6);
  }
  expect(link.firstChild!.textContent).toBe("Station log");
});

test("a citation on the same page stays in this tab", async () => {
  await render(<ChatMessage message={reply({ ...log, href: "#gauge" })} />);
  const link = page.getByRole("link", { name: "Station log", exact: true });
  await expect.element(link).toHaveAttribute("href", "#gauge");
  await expect.element(link).not.toHaveAttribute("target");
});

test("a destination that cannot be opened is shown as text", async () => {
  await render(
    <ChatMessage
      message={reply(
        { ...log, title: "Empty", href: "https://" },
        { ...log, title: "Script", href: "javascript:alert(1)" },
      )}
    />,
  );
  await expect.element(page.getByText("Empty")).toBeVisible();
  await expect.element(page.getByText("Script")).toBeVisible();
  expect(document.querySelector("a")).toBeNull();
});

test("the marks of links and details point the other way in right-to-left text", async () => {
  const message = reply(log, { type: "tool", name: "Lookup", status: "success", detail: "Two stations" });
  const { rerender } = await render(<ChatMessage message={message} />);
  const transform = (selector: string, part?: string) =>
    getComputedStyle(document.querySelector(selector)!, part).transform;
  const [link, details] = [transform("a svg"), transform("summary", "::after")];
  await rerender(<ChatMessage message={message} />, { direction: "rtl" });
  expect(transform("a svg")).not.toBe(link);
  expect(transform("summary", "::after")).not.toBe(details);
});

test("a plain link inside a reply is underlined at the size of its text, and a class can replace that", async () => {
  await render(
    <>
      <style>{"@layer aquarelle { .own-link { color: rgb(1, 2, 3) } }"}</style>
      <ChatMessage
        message={reply(log)}
        renderPart={() => (
          <>
            <a href="#plain">Plain</a>
            <a href="#own" className="own-link">
              Own
            </a>
          </>
        )}
      />
    </>,
  );
  const style = (name: string) => getComputedStyle(page.getByRole("link", { name }).element());
  expect(style("Plain").textDecorationLine).toBe("underline");
  expect(style("Plain").fontSize).toBe("16px");
  expect(style("Own").color).toBe("rgb(1, 2, 3)");
});
