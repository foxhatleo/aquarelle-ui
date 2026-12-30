import { expect, test } from "vitest";

import type { ChatPart } from "../src/chat/parts.js";
import { createSession, type ChatStream, type Message, type StreamRequest } from "../src/chat/session.js";

const quiet = { onError: () => {} };
const text = (words: string): ChatPart => ({ type: "text", text: words });
const history: Message[] = [
  { id: "q1", author: "user", parts: [text("First")] },
  { id: "a1", author: "assistant", parts: [text("One")] },
];
const tool = (status: "awaiting" | "success" | "denied") =>
  ({ type: "tool", id: "tidy", name: "Tidy up", status, approvalId: "op" }) as ChatPart;
const offline = new Error("offline");
type Script = (string | ChatPart | Error)[];

/** Plays a script for each request, and notes why each one came. */
function setup(messages: readonly Message[], ...scripts: Script[]) {
  const requests: StreamRequest[] = [];
  const stream: ChatStream = async function* (request) {
    requests.push(request);
    for (const step of scripts[requests.length - 1] ?? []) {
      if (step instanceof Error) throw step;
      yield step;
    }
  };
  /** The reasons, and for each request the number of the first one with its key. */
  const seen = () =>
    requests.map(({ reason, idempotencyKey }) => [
      reason,
      requests.findIndex((request) => request.idempotencyKey === idempotencyKey),
    ]);
  return { store: createSession(messages), stream, requests, seen };
}

test("a new message has a new key, and every retry repeats that key", async () => {
  const { store, stream, requests, seen } = setup([], [offline], ["Most", offline], [offline], ["One"], ["Two"]);
  await store.send(stream, "First", undefined, quiet);
  await store.retry(stream, quiet);
  // The same words with the same settings are the question that failed.
  await store.send(stream, "First", undefined, quiet);
  await store.retry(stream, quiet);
  await store.send(stream, "First", undefined, quiet);
  expect(seen()).toEqual([
    ["send", 0],
    ["retry", 0],
    ["retry", 0],
    ["retry", 0],
    ["send", 4],
  ]);
  expect(requests[3]?.messages).toEqual(requests[0]?.messages);
  for (const { idempotencyKey } of requests) expect(idempotencyKey.length).toBeGreaterThan(8);
});

test("another reply and an edited question are new requests, and their retries are not", async () => {
  const { store, stream, requests, seen } = setup(history, ["Two"], [offline], ["Three"], [offline], ["Four"]);
  await store.regenerate(stream, "a1", undefined, quiet);
  await store.regenerate(stream, store.getSnapshot().messages[1]!.id, undefined, quiet);
  await store.retry(stream, quiet);
  await store.edit(stream, "q1", "Second", quiet);
  await store.retry(stream, quiet);
  expect(seen()).toEqual([
    ["regenerate", 0],
    ["regenerate", 1],
    ["retry", 1],
    ["edit", 3],
    ["retry", 3],
  ]);
  // The question keeps its ID when another reply is asked for, so that ID cannot tell two replies apart.
  expect(requests.slice(0, 3).map(({ messages }) => messages.at(-1)?.id)).toEqual(["q1", "q1", "q1"]);
  expect(requests[4]?.messages).toEqual(requests[3]?.messages);
});

test("a reply that goes on after approvals is a request of its own", async () => {
  const { store, stream, requests, seen } = setup(
    [],
    [tool("awaiting")],
    [offline],
    [tool("success"), offline],
    ["Tidy."],
  );
  await store.send(stream, "Tidy up", undefined, quiet);
  await store.decide(stream, "op", true, quiet);
  // The tool never reported back, so the reader decides again. That is another choice, and it can be a different one.
  await store.retry(stream, quiet);
  expect(requests).toHaveLength(2);
  await store.decide(stream, "op", true, quiet);
  await store.retry(stream, quiet);
  expect(seen()).toEqual([
    ["send", 0],
    ["approval", 1],
    ["approval", 2],
    ["retry", 2],
  ]);
  expect(requests[3]?.approvals).toEqual(requests[2]?.approvals);
  expect(store.getSnapshot().status).toBe("complete");
});

test("Retry after the reader stopped a waiting reply asks for another reply", async () => {
  // The server has a finished reply for the first key. It would propose the same tool again.
  for (const messages of [[], [history[0]!, { ...history[1]!, parts: [tool("awaiting")] }]]) {
    const asks: Script[] = messages.length ? [] : [[tool("awaiting")]];
    const { store, stream, seen } = setup(messages, ...asks, [offline], ["Nothing to do."]);
    if (!messages.length) await store.send(stream, "First", undefined, quiet);
    expect(store.getSnapshot().status).toBe("awaiting");
    store.stop();
    await store.retry(stream, quiet);
    await store.retry(stream, quiet);
    const at = asks.length;
    expect(seen().slice(at)).toEqual([
      ["regenerate", at],
      ["retry", at],
    ]);
  }
});

test("a server that saves each reply under its key returns the right one, also for a request that got lost", async () => {
  const saved = new Map<string, string>();
  let connection: "works" | "loses requests" | "loses replies" = "works";
  // The rule of docs/CONVERSATION.md.
  const stream: ChatStream = async function* ({ idempotencyKey }) {
    if (connection === "loses requests") throw offline;
    const reply = saved.get(idempotencyKey) ?? `Reply ${saved.size + 1}`;
    saved.set(idempotencyKey, reply);
    if (connection === "loses replies") throw offline;
    yield reply;
  };
  const store = createSession([]);
  const shown = () => store.getSnapshot().messages.at(-1);
  async function regenerate(lost: typeof connection) {
    connection = lost;
    await store.regenerate(stream, shown()!.id, undefined, quiet);
    expect(store.getSnapshot().status).toBe("failed");
    connection = "works";
    await store.retry(stream, quiet);
  }
  await store.send(stream, "First", undefined, quiet);
  expect(shown()?.parts).toEqual([text("Reply 1")]);
  // The server has only the old reply of this question, which the reader did not want.
  await regenerate("loses requests");
  expect(shown()?.parts).toEqual([text("Reply 2")]);
  // The server has written this one, and it does so once.
  await regenerate("loses replies");
  expect(shown()?.parts).toEqual([text("Reply 3")]);
  expect(saved.size).toBe(3);
});
