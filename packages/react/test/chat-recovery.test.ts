import { beforeEach, expect, test, vi } from "vitest";

import type { ChatPart } from "../src/chat/parts.js";
import { createSession, type ChatStream } from "../src/chat/session.js";

// Each failure here is planned, and a session without onError logs it.
beforeEach(() => void vi.spyOn(console, "error").mockImplementation(() => {}));

const partial = { author: "assistant", interrupted: true, parts: [{ type: "text", text: "Most of the answer" }] };
const offline: ChatStream = () => {
  throw new Error("offline");
};
const interrupted: ChatStream = async function* () {
  yield "Most of the answer";
  throw new Error("offline");
};
function reply(...parts: (string | ChatPart)[]): ChatStream {
  return async function* () {
    yield* parts;
  };
}

test("a stopped reply survives failing retries until one succeeds", async () => {
  const store = createSession([]);
  await store.send(async function* () {
    yield "Most of the answer";
    store.stop();
  }, "ask");
  const [question] = store.getSnapshot().messages;
  for (let attempt = 0; attempt < 2; attempt++) {
    expect(await store.retry(offline)).toBe(false);
    expect(store.getSnapshot()).toMatchObject({ status: "failed", messages: [{ author: "user" }, partial] });
  }
  let sent = 0;
  const seen: unknown[] = [];
  const watching = store.subscribe(() => seen.push(store.getSnapshot().messages.at(-1)));
  const retry = store.retry(async function* ({ messages }) {
    sent = messages.length;
    yield "A whole answer";
  });
  expect(await retry).toBe(true);
  watching();
  expect(sent).toBe(1);
  expect(seen[0]).toMatchObject(partial);
  expect(store.getSnapshot().messages).toMatchObject([
    { id: question?.id, author: "user" },
    { author: "assistant", parts: [{ type: "text", text: "A whole answer" }] },
  ]);
  expect(store.getSnapshot().messages[1]).not.toHaveProperty("interrupted");
});

test("stopping a retry before it has output keeps the earlier reply", async () => {
  const store = createSession([]);
  await store.send(interrupted, "ask");
  await store.retry(async function* () {
    store.stop();
    yield "late";
  });
  expect(store.getSnapshot()).toMatchObject({ status: "stopped", messages: [{ author: "user" }, partial] });
});

test("resending the same prompt keeps the earlier reply too", async () => {
  const store = createSession([]);
  await store.send(interrupted, "ask", { effort: "High" });
  await store.send(offline, "ask", { effort: "High" });
  expect(store.getSnapshot()).toMatchObject({ status: "failed", messages: [{ author: "user" }, partial] });
  expect(store.getSnapshot().messages).toHaveLength(2);
});

const attempts: [string, ChatPart[]][] = [
  ["an unfinished tool", [{ type: "tool", name: "Lookup", status: "pending" }]],
  ["a finished tool", [{ type: "tool", name: "Lookup", status: "success" }]],
  ["an empty text object", [{ type: "text", text: "" }]],
  [
    "blank text and code",
    [
      { type: "text", text: " \n" },
      { type: "code", source: " " },
    ],
  ],
];
test.each(attempts)("a retry that yields only %s restores the earlier text", async (_, parts) => {
  const store = createSession([]);
  await store.send(interrupted, "ask");
  const seen: string[] = [];
  const watching = store.subscribe(() => seen.push(JSON.stringify(store.getSnapshot().messages)));
  expect(await store.retry(reply(...parts))).toBe(false);
  watching();
  for (const messages of seen) expect(messages).toContain("Most of the answer");
  expect(store.getSnapshot()).toMatchObject({ status: "failed", messages: [{ author: "user" }, partial] });
  expect(store.getSnapshot().messages).toHaveLength(2);
});

test("tool activity stays visible beside the earlier reply until the retry has output", async () => {
  const store = createSession([]);
  await store.send(interrupted, "ask");
  const seen: unknown[] = [];
  const watching = store.subscribe(() =>
    seen.push(store.getSnapshot().messages.map(({ parts }) => parts.map((part) => part.type))),
  );
  await store.retry(
    reply(
      { type: "tool", id: "1", name: "Lookup", status: "success" },
      { type: "citation", title: "Log", href: "#log" },
    ),
  );
  watching();
  expect(seen).toEqual([
    [["text"], ["text"]],
    [["text"], ["text"], ["tool"]],
    [["text"], ["tool", "citation"]],
    [["text"], ["tool", "citation"]],
  ]);
  expect(store.getSnapshot().status).toBe("complete");
});

test("a retry that breaks off after some output keeps that newer output", async () => {
  const store = createSession([]);
  await store.send(interrupted, "ask");
  await store.retry(async function* () {
    yield "Newer";
    throw new Error("offline");
  });
  expect(store.getSnapshot().messages).toMatchObject([
    { author: "user" },
    { interrupted: true, parts: [{ type: "text", text: "Newer" }] },
  ]);
});

test("a retry without parts keeps the tool rows of a first attempt that had no text", async () => {
  const store = createSession([]);
  await store.send(reply({ type: "tool", name: "Lookup", status: "pending" }), "ask");
  await store.retry(offline);
  expect(store.getSnapshot().messages.at(-1)?.parts).toEqual([{ type: "tool", name: "Lookup", status: "failed" }]);
});

test.each<[string, (string | ChatPart)[]]>([
  ["blank text", [" ", "\n"]],
  ["blank code", [{ type: "code", source: "\n" }]],
])("a retry that yields only %s keeps the tool rows of a first attempt", async (_, parts) => {
  const store = createSession([]);
  await store.send(reply({ type: "tool", name: "Lookup", status: "pending" }), "ask");
  const kept = store.getSnapshot().messages;
  expect(await store.retry(reply(...parts))).toBe(false);
  expect(store.getSnapshot()).toEqual({ status: "failed", messages: kept, error: expect.any(Error) });
});

test("newer tool rows replace the tool rows of a first attempt", async () => {
  const store = createSession([]);
  await store.send(reply({ type: "tool", name: "Lookup", status: "pending" }), "ask");
  expect(await store.retry(reply(" ", { type: "tool", name: "Lookup", status: "success" }))).toBe(true);
  expect(store.getSnapshot()).toMatchObject({
    status: "complete",
    messages: [{ author: "user" }, { parts: [{ type: "text" }, { type: "tool", status: "success" }] }],
  });
});

test("the same prompt with changed settings appends a new turn", async () => {
  const store = createSession([]);
  await store.send(interrupted, "ask", { effort: "High" });
  await store.send(reply("Short answer"), "ask", { effort: "Low" });
  expect(store.getSnapshot().messages).toMatchObject([
    { author: "user", settings: { effort: "High" } },
    { ...partial, settings: { effort: "High" } },
    { author: "user", settings: { effort: "Low" } },
    { author: "assistant", settings: { effort: "Low" }, parts: [{ text: "Short answer" }] },
  ]);
});
