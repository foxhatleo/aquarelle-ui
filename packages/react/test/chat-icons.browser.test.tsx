import "../src/chat/styles.css";
import { expect, test } from "vitest";
import { commands, page } from "vitest/browser";

import { Chat, type ChatPart, type Message } from "../src/chat/index.js";
import { render } from "./render.js";

const statuses = ["pending", "success", "failed", "stopped", "denied"] as const;
const tools = statuses.map((status): ChatPart => ({ type: "tool", name: status, status }));
const messages: Message[] = [
  { id: "q", author: "user", parts: [{ type: "text", text: "Compare" }] },
  {
    id: "a",
    author: "assistant",
    parts: [
      { type: "citation", title: "Log", href: "https://example.com/log" },
      { type: "file", name: "depths.csv", href: "https://example.com/depths.csv" },
      ...tools,
      { type: "tool", id: "tidy", name: "awaiting", status: "awaiting", approvalId: "op" },
    ],
  },
];
const idle = async function* () {};

test("a chat draws every icon with the shared set, and each status of a tool has its own", async () => {
  await render(
    <Chat
      stream={idle}
      defaultMessages={messages}
      defaultDraft="Next"
      defaultAttachments={[{ type: "file", id: "log", name: "log.csv" }]}
    />,
  );
  await expect.element(page.getByRole("button", { name: "Edit question" })).toBeVisible();
  const icons = [...document.querySelectorAll("svg")];
  expect(icons.length).toBeGreaterThanOrEqual(12);
  // The grid and the filled outlines of Phosphor. Strokes of our own were thinner or heavier than the icons around them.
  for (const icon of icons) {
    expect(icon.getAttribute("viewBox"), icon.outerHTML).toBe("0 0 256 256");
    expect(icon.getAttribute("aria-hidden")).toBe("true");
    expect(getComputedStyle(icon).stroke).toBe("none");
  }
  const drawings = [...document.querySelectorAll(".aq-tool path")].map((path) => path.getAttribute("d"));
  expect(new Set(drawings).size).toBe(statuses.length + 1);
  expect(await commands.audit()).toEqual([]);
});
