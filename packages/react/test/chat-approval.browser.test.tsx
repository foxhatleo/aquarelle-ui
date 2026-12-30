import "../src/styles/styles.css";
import "../src/chat/styles.css";
import { useState } from "react";
import { expect, test, vi } from "vitest";
import { commands, page, userEvent } from "vitest/browser";

import {
  Chat,
  Transcript,
  useChatSession,
  type ChatActions,
  type ChatPart,
  type ChatStream,
  type Message,
  type StreamRequest,
} from "../src/chat/index.js";
import { render, serve } from "./render.js";

const quiet = () => {};
const field = page.getByRole("textbox");
const status = page.getByRole("status");
const retry = page.getByRole("button", { name: "Retry" });
const button = (verb: "Approve" | "Deny", name = "Delete station 4") =>
  page.getByRole("button", { name: `${verb} ${name}`, exact: true });
const group = (name: string) => page.getByRole("group", { name, exact: true });
const tool = (id: string, input: unknown = { station: Number(id) }): ChatPart => ({
  type: "tool",
  id,
  name: `Delete station ${id}`,
  status: "awaiting",
  approvalId: `op-${id}`,
  input,
});
const conversation = (...parts: ChatPart[]): Message[] => [
  { id: "q1", author: "user", parts: [{ type: "text", text: "Tidy up" }] },
  { id: "a1", author: "assistant", parts },
];
const inputs = () => Array.from(document.querySelectorAll(".aq-approval > pre"), (node) => node.textContent);
const height = (name: string) => group(name).element().getBoundingClientRect().height;
const focus = (target: ReturnType<typeof button>) => (target.element() as HTMLElement).focus();

/** Runs approved tools when told to, and counts its requests. */
function server() {
  const requests: StreamRequest[] = [];
  let next = quiet;
  const stream: ChatStream = async function* (request) {
    requests.push(request);
    await new Promise<void>((resolve) => (next = resolve));
    for (const { id, approved } of request.approvals ?? [])
      if (approved) yield { type: "tool", id, name: `Deleted station ${id}`, status: "success" };
    yield "All tidy.";
  };
  return { requests, stream, finish: () => next() };
}

test("a waiting tool shows its input, and a choice goes on in the same reply", async () => {
  const { requests, stream, finish } = server();
  await render(<Chat stream={stream} defaultMessages={conversation(tool("4"))} />);
  await expect.element(group("Delete station 4 Waiting for approval")).toBeVisible();
  expect(inputs()).toEqual(['{\n  "station": 4\n}']);
  await expect.element(status).toHaveTextContent("Waiting for your approval");
  // The buttons say it already, so the status is only announced.
  expect(status.element().getBoundingClientRect().width).toBe(1);
  expect(document.activeElement).toBe(document.body);
  expect(await commands.audit()).toEqual([]);
  const before = height("Delete station 4 Waiting for approval");
  await userEvent.click(button("Approve"));
  const row = group("Delete station 4 In progress");
  await expect.element(row).toHaveFocus();
  expect(height("Delete station 4 In progress")).toBe(before);
  await expect.element(status).toHaveTextContent("Waiting for a reply…");
  expect(requests).toMatchObject([{ approvals: [{ approvalId: "op-4", input: { station: 4 }, approved: true }] }]);
  finish();
  await expect.element(page.getByText("All tidy.")).toBeVisible();
  await expect.element(page.getByRole("article")).toHaveLength(2);
  // The record of what was approved stays, and so does focus.
  expect(inputs()).toEqual(['{\n  "station": 4\n}']);
  await expect.element(group("Deleted station 4 Completed")).toHaveFocus();
  await expect.element(status).toHaveTextContent("Reply complete");
  expect(await commands.audit()).toEqual([]);
});

test("a double click and a held Enter reach one Approve only", async () => {
  const onToolDecision = vi.fn<NonNullable<ChatActions["onToolDecision"]>>();
  const { stream, requests } = server();
  function Conversation() {
    const actions = useChatSession(stream, conversation(tool("4"), tool("7"), tool("9")));
    return (
      <Chat
        {...actions}
        onToolDecision={(...args) => {
          onToolDecision(...args);
          actions.onToolDecision(...args);
        }}
      />
    );
  }
  await render(<Conversation />);
  const size = height("Delete station 4 Waiting for approval");
  await userEvent.dblClick(button("Approve"));
  await expect.element(group("Delete station 4 Approved")).toHaveFocus();
  expect(height("Delete station 4 Approved")).toBe(size);
  focus(button("Approve", "Delete station 7"));
  await userEvent.keyboard("{Enter>4/}");
  await expect.element(group("Delete station 7 Approved")).toHaveFocus();
  expect(onToolDecision.mock.calls).toEqual([
    ["op-4", true],
    ["op-7", true],
  ]);
  // One tool still waits, and nothing has been sent.
  await expect.element(status).toHaveTextContent("Waiting for your approval");
  expect(requests).toHaveLength(0);
  focus(button("Deny", "Delete station 9"));
  await userEvent.keyboard(" ");
  await expect.element(group("Delete station 9 Denied")).toHaveFocus();
  await expect.element(group("Delete station 4 In progress")).toBeVisible();
  expect(requests).toHaveLength(1);
});

test("a choice survives a chat that leaves and returns", async () => {
  const { stream } = server();
  function Panel({ open }: { open: boolean }) {
    const actions = useChatSession(stream, conversation(tool("4"), tool("7")));
    return open ? <Chat {...actions} /> : null;
  }
  const { rerender } = await render(<Panel open />);
  await userEvent.click(button("Deny"));
  await rerender(<Panel open={false} />);
  await rerender(<Panel open />);
  await expect.element(group("Delete station 4 Denied")).toBeVisible();
  await expect.element(button("Approve")).not.toBeInTheDocument();
  await expect.element(button("Approve", "Delete station 7")).toBeVisible();
});

test("the library asks even if the application draws or hides the tool", async () => {
  const messages = conversation(tool("4"), tool("7"));
  await render(
    <Transcript
      messages={messages}
      status="awaiting"
      onToolDecision={quiet}
      renderPart={(part) => ("id" in part && part.id === "4" ? false : <b>My own card</b>)}
    />,
  );
  await expect.element(button("Approve")).toBeVisible();
  expect(inputs()).toHaveLength(2);
  await expect.element(page.getByText("My own card").first()).toBeVisible();
  await expect.element(button("Approve", "Delete station 7")).toBeVisible();
});

test("buttons need a session that waits and takes the choice", async () => {
  const messages = conversation(tool("4"));
  const { rerender } = await render(<Transcript messages={messages} status="awaiting" />);
  await expect.element(group("Delete station 4 Waiting for approval")).toBeVisible();
  await expect.element(page.getByText("Waiting for approval")).toBeVisible();
  await expect.element(button("Approve")).not.toBeInTheDocument();
  for (const other of ["idle", "sending", "streaming", "failed"] as const) {
    await rerender(<Transcript messages={messages} status={other} onToolDecision={quiet} />);
    await expect.element(button("Approve")).not.toBeInTheDocument();
  }
  await rerender(<Transcript messages={messages} status="awaiting" onToolDecision={quiet} />);
  await expect.element(button("Approve")).toBeVisible();
});

test("a host that takes its time gets one choice, and can ask again", async () => {
  const onToolDecision = vi.fn<(approvalId: string, approved: boolean) => void>();
  const messages = conversation(tool("4"));
  const { rerender } = await render(
    <Transcript messages={messages} status="awaiting" onToolDecision={onToolDecision} />,
  );
  await userEvent.click(button("Deny"));
  await rerender(<Transcript messages={messages} status="awaiting" onToolDecision={onToolDecision} />);
  await expect.element(group("Delete station 4 Denied")).toHaveFocus();
  expect(onToolDecision.mock.calls).toEqual([["op-4", false]]);
  await rerender(<Transcript messages={conversation(tool("4"))} status="awaiting" onToolDecision={onToolDecision} />);
  await expect.element(button("Approve")).toBeVisible();
});

test("a failed continuation offers Retry, which asks again", async () => {
  let online = false;
  const stream: ChatStream = async function* ({ approvals = [] }) {
    if (!online) throw new Error("offline");
    for (const { id } of approvals) yield { type: "tool", id, name: `Deleted station ${id}`, status: "success" };
    yield "All tidy.";
  };
  await render(<Chat stream={stream} defaultMessages={conversation(tool("4"))} onError={quiet} />);
  await userEvent.click(button("Approve"));
  await expect.element(group("Delete station 4 Failed")).toBeVisible();
  online = true;
  await userEvent.click(retry);
  await expect.element(field).toHaveFocus();
  await expect.element(status).toHaveTextContent("Waiting for your approval");
  await userEvent.click(button("Approve"));
  await expect.element(group("Deleted station 4 Completed")).toBeVisible();
  await expect.element(retry).not.toBeInTheDocument();
});

test("a new question denies the waiting tool", async () => {
  const { stream, requests } = server();
  await render(<Chat stream={stream} defaultMessages={conversation(tool("4"))} />);
  await userEvent.fill(field, "Leave them");
  await userEvent.keyboard("{Enter}");
  await expect.element(group("Delete station 4 Denied")).toBeVisible();
  await expect.element(button("Approve")).not.toBeInTheDocument();
  await expect.element(field).toHaveValue("");
  expect(requests).toMatchObject([{ prompt: "Leave them" }]);
  expect(requests[0]).not.toHaveProperty("approvals");
});

test("a reader who has scrolled away sees that the reply waits", async () => {
  const long = Array.from({ length: 40 }, (_, i): Message => ({
    id: `m${i}`,
    author: i % 2 ? "assistant" : "user",
    parts: [{ type: "text", text: `Message ${i}` }],
  }));
  await render(<Chat stream={async function* () {}} defaultMessages={[...long, ...conversation(tool("4"))]} />);
  const region = page.getByRole("region", { name: "Conversation" }).element();
  await expect.element(button("Approve")).toBeInViewport();
  region.scrollTop = 0;
  await expect.poll(() => status.element().getBoundingClientRect().width).toBeGreaterThan(50);
});

test("nothing hidden in the input can mislead the reader", async () => {
  const circular: Record<string, unknown> = { station: 4n };
  circular["self"] = circular;
  await render(
    <Transcript
      messages={conversation(
        tool("4", { path: "/logs/\u202Etxt.exe", note: "a\u200Bb" }),
        tool("5", "rm \u2066-rf\u2069 /logs"),
        tool("6", circular),
      )}
      status="awaiting"
      onToolDecision={quiet}
    />,
  );
  expect(inputs()).toEqual([
    '{\n  "path": "/logs/\\u{202e}txt.exe",\n  "note": "a\\u{200b}b"\n}',
    "rm \\u{2066}-rf\\u{2069} /logs",
    "[object Object]",
  ]);
});

test("the words can be translated, with the tool where the language wants it", async () => {
  const labels = {
    awaiting: "Wartet auf Ihre Freigabe",
    approve: "Freigeben",
    deny: "Ablehnen",
    approveTool: (name: string) => `${name}: Freigeben`,
    denyTool: (name: string) => `${name}: Ablehnen`,
    approved: "Freigegeben",
    tools: { awaiting: "Wartet", denied: "Abgelehnt" },
  };
  await render(
    <Chat stream={server().stream} defaultMessages={conversation(tool("4"), tool("7"), tool("9"))} labels={labels} />,
  );
  await expect.element(status).toHaveTextContent("Wartet auf Ihre Freigabe");
  await expect.element(page.getByRole("button", { name: /Approve|Deny/ })).not.toBeInTheDocument();
  await userEvent.click(page.getByRole("button", { name: "Delete station 4: Freigeben" }));
  await expect.element(group("Delete station 4 Freigegeben")).toBeVisible();
  await userEvent.click(page.getByRole("button", { name: "Delete station 7: Ablehnen" }));
  await expect.element(group("Delete station 7 Abgelehnt")).toBeVisible();
  await expect.element(group("Delete station 9 Wartet")).toBeVisible();
});

test("a saved conversation waits in server markup too", async () => {
  function Saved() {
    const [stream] = useState(() => server().stream);
    return <Chat stream={stream} defaultMessages={conversation(tool("4"))} />;
  }
  const { container, hydrate } = await serve(<Saved />);
  expect(container.querySelectorAll(".aq-approval button")).toHaveLength(2);
  const problems = await hydrate();
  await userEvent.click(button("Approve"));
  await expect.element(group("Delete station 4 In progress")).toHaveFocus();
  expect(problems()).toEqual([]);
});

test.for(["ltr", "rtl"] as const)(
  "a long input fits a narrow chat, and keeps its size after a choice (%s)",
  async (direction) => {
    const input = {
      path: "/archive/" + "stations-".repeat(20),
      reason: "The pole at the North Jetty was replaced in July.",
    };
    await render(
      <div style={{ inlineSize: 288 }}>
        <Transcript
          messages={conversation(tool("4", input))}
          status="awaiting"
          onToolDecision={quiet}
          labels={{ approve: "Löschung freigeben", deny: "Löschung ablehnen" }}
        />
      </div>,
      { direction },
    );
    const region = page.getByRole("region").element();
    expect(region.scrollWidth).toBeLessThanOrEqual(region.clientWidth);
    const text = document.querySelector<HTMLElement>(".aq-approval > pre")!;
    expect(text.scrollWidth).toBeLessThanOrEqual(text.clientWidth);
    expect(text.scrollHeight).toBeLessThanOrEqual(text.clientHeight);
    expect(getComputedStyle(text).direction).toBe("ltr");
    for (const node of document.querySelectorAll(".aq-approval button"))
      expect(node.getBoundingClientRect().height).toBeGreaterThanOrEqual(24);
    const row = document.querySelector(".aq-approval")!;
    const before = row.getBoundingClientRect().height;
    await userEvent.click(page.getByRole("button", { name: /freigeben/ }));
    await expect.element(page.getByText("Approved")).toBeVisible();
    expect(row.getBoundingClientRect().height).toBe(before);
  },
);

test("a reply that goes on has no footer or Copy button until it ends", async () => {
  const { stream, finish } = server();
  const messages = conversation({ type: "text", text: "Shall I?" }, tool("4"));
  await render(<Chat stream={stream} defaultMessages={messages} renderMeta={({ author }) => `Asked by ${author}`} />);
  const footer = page.getByText("Asked by assistant");
  const copy = page.getByRole("button", { name: /^Copy reply/ });
  await expect.element(footer).toBeVisible();
  await userEvent.click(button("Approve"));
  await expect.element(status).toHaveTextContent("Waiting for a reply…");
  await expect.element(footer).not.toBeInTheDocument();
  await expect.element(copy).not.toBeInTheDocument();
  finish();
  await expect.element(page.getByText("All tidy.")).toBeVisible();
  await expect.element(footer).toBeVisible();
  await expect.element(copy).toBeVisible();
});

test("a reply that another one is to replace keeps its footer and Copy button meanwhile", async () => {
  const messages = conversation({ type: "text", text: "Both stations are tidy." });
  await render(<Transcript messages={messages} status="sending" renderMeta={() => "Atlas"} />);
  await expect.element(page.getByText("Atlas").last()).toBeVisible();
  await expect.element(page.getByRole("button", { name: /^Copy reply/ })).toBeInTheDocument();
});

test("an edited question can be taken back while its tool waits and after a denial", async () => {
  const stream: ChatStream = async function* ({ approvals }) {
    if (!approvals) yield tool("4");
  };
  await render(<Chat stream={stream} defaultMessages={conversation({ type: "text", text: "All tidy." })} />);
  const restore = page.getByRole("button", { name: "Restore previous version" });
  for (const deny of [false, true]) {
    focus(page.getByRole("button", { name: "Edit question" }));
    await userEvent.keyboard("{Enter} now{Enter}");
    await expect.element(button("Deny")).toBeVisible();
    await expect.element(restore).toBeVisible();
    if (deny) {
      focus(button("Deny"));
      await userEvent.keyboard("{Enter}");
      await expect.element(group("Delete station 4 Denied")).toBeVisible();
      await expect.element(status).toHaveTextContent("Reply complete");
    }
    expect(await commands.audit()).toEqual([]);
    focus(restore);
    await userEvent.keyboard("{Enter}");
    await expect.element(page.getByText("All tidy.")).toBeVisible();
    await expect.element(restore).not.toBeInTheDocument();
    await expect.element(button("Approve")).not.toBeInTheDocument();
    await expect.element(field).toHaveFocus();
  }
});
