import { expect, test, vi } from "vitest";

import type { ChatPart } from "../src/chat/parts.js";
import { createSession, type ChatStream, type Message, type StreamRequest } from "../src/chat/session.js";

const quiet = { onError: () => {} };
const log: ChatPart = { type: "file", id: "log", name: "tide-log.csv" };
const history: Message[] = [
  { id: "q1", author: "user", settings: { effort: "High" }, parts: [{ type: "text", text: "First" }, log] },
  { id: "a1", author: "assistant", parts: [{ type: "text", text: "One" }] },
  { id: "q2", author: "user", parts: [{ type: "text", text: "Second" }] },
  { id: "a2", author: "assistant", parts: [{ type: "text", text: "Two" }] },
];
const reply = (...parts: (string | ChatPart)[]): ChatStream =>
  async function* () {
    yield* parts;
  };
const offline: ChatStream = () => {
  throw new Error("offline");
};
const texts = (store: ReturnType<typeof createSession>) =>
  store.getSnapshot().messages.map(({ parts }) => parts.flatMap((part) => (part.type === "text" ? part.text : [])));

test("an edited question shows at once and replaces the messages after it", async () => {
  const store = createSession(history);
  const requests: StreamRequest[] = [];
  const next = Promise.withResolvers<void>();
  const edited = store.edit(
    async function* (request) {
      requests.push(request);
      await next.promise;
      yield "Eins";
    },
    "q1",
    "Erste",
    quiet,
  );
  expect(store.getSnapshot().status).toBe("sending");
  expect(store.getSnapshot().messages).toMatchObject([
    { author: "user", settings: { effort: "High" }, parts: [{ type: "text", text: "Erste" }, log] },
  ]);
  // Another question is another request, for a server that uses the ID against duplicates.
  expect(store.getSnapshot().messages[0]?.id).not.toBe("q1");
  next.resolve();
  expect(await edited).toBe(true);
  expect(requests).toMatchObject([{ prompt: "Erste", attachments: [log], settings: { effort: "High" } }]);
  expect(requests[0]?.messages).toEqual(store.getSnapshot().messages.slice(0, 1));
  expect(texts(store)).toEqual([["Erste"], ["Eins"]]);
  expect(store.canRestore()).toBe(false);
});

test("the previous version waits through failed and stopped attempts", async () => {
  const store = createSession(history);
  expect(await store.edit(offline, "q1", "Erste", quiet)).toBe(false);
  expect(texts(store)).toEqual([["Erste"]]);
  expect(store.getSnapshot()).toMatchObject({ status: "failed", messages: [{ interrupted: true }] });
  for (const attempt of [offline, reply({ type: "reasoning", text: "Hmm" }), reply(" ")]) {
    expect(await store.retry(attempt, quiet)).toBe(false);
    expect(store.canRestore()).toBe(true);
  }
  await store.retry(async function* () {
    yield { type: "tool", id: "1", name: "Lookup", status: "pending" };
    store.stop();
  }, quiet);
  expect(store.getSnapshot().status).toBe("stopped");
  // A second edit and a newer question still have no answer, so the version with answers is the one to return to.
  await store.edit(offline, store.getSnapshot().messages[0]!.id, "Erstens", quiet);
  await store.send(offline, "And June?", undefined, quiet);
  store.restore();
  expect(store.getSnapshot()).toEqual({ status: "idle", messages: history });
  expect(store.canRestore()).toBe(false);
  expect(await store.retry(reply("Late"), quiet)).toBe(false);
});

test("the first output takes the place of the previous version", async () => {
  const store = createSession(history);
  const breaking: ChatStream = async function* () {
    yield "Ei";
    throw new Error("offline");
  };
  await store.edit(breaking, "q2", "Zweite", quiet);
  expect(texts(store)).toEqual([["First"], ["One"], ["Zweite"], ["Ei"]]);
  expect(store.getSnapshot().messages.slice(0, 2)).toEqual(history.slice(0, 2));
  expect(store.canRestore()).toBe(false);
  store.restore();
  expect(store.getSnapshot().status).toBe("failed");
});

test("a reply without an answer completes and the previous version still waits", async () => {
  const store = createSession(history);
  const lookup: ChatPart = { type: "tool", id: "1", name: "Lookup", status: "success" };
  expect(await store.edit(reply(lookup), "q1", "Erste", quiet)).toBe(true);
  expect(store.getSnapshot()).toMatchObject({ status: "complete", messages: [{}, { parts: [lookup] }] });
  expect(store.canRestore()).toBe(true);
  await store.send(reply(lookup), "And June?", undefined, quiet);
  store.restore();
  expect(store.getSnapshot()).toEqual({ status: "idle", messages: history });
  // An answer to any later question ends it.
  await store.edit(reply(lookup), "q1", "Erste", quiet);
  await store.send(reply("June"), "And June?", undefined, quiet);
  expect(store.canRestore()).toBe(false);
});

test("restoring waits for a running attempt to end", async () => {
  const store = createSession(history);
  const edited = store.edit(
    async function* ({ signal }) {
      await new Promise<void>((resolve) => signal.addEventListener("abort", () => resolve()));
      yield "Late";
    },
    "q2",
    "Zweite",
    quiet,
  );
  expect(store.canRestore()).toBe(false);
  store.restore();
  expect(store.getSnapshot().status).toBe("sending");
  store.stop();
  store.restore();
  expect(await edited).toBe(false);
  expect(store.getSnapshot()).toEqual({ status: "idle", messages: history });
});

test("nothing of a stopped reply reaches the edited question", async () => {
  const store = createSession(history);
  const gate = Promise.withResolvers<void>();
  const onError = vi.fn<(error: unknown) => void>();
  const old = store.send(
    async function* () {
      yield "Old";
      await gate.promise;
      yield "Late";
      throw new Error("late");
    },
    "Third",
    undefined,
    { onError },
  );
  await expect.poll(() => store.getSnapshot().status).toBe("streaming");
  // Editing waits for Stop, because the reply would be lost without a word.
  expect(await store.edit(reply("New"), "q1", "Erste", quiet)).toBe(false);
  store.stop();
  const edited = store.edit(reply("Eins"), "q1", "Erste", quiet);
  gate.resolve();
  expect(await old).toBe(false);
  expect(await edited).toBe(true);
  expect(texts(store)).toEqual([["Erste"], ["Eins"]]);
  expect(onError).not.toHaveBeenCalled();
});

test("another conversation drops the previous version", async () => {
  const store = createSession(history);
  await store.edit(offline, "q1", "Erste", quiet);
  store.setMessages([]);
  expect(store.canRestore()).toBe(false);
  store.restore();
  expect(store.getSnapshot()).toEqual({ status: "idle", messages: [] });
});

test("only a question can be edited, and it needs text or a file", async () => {
  const stream = vi.fn<ChatStream>(reply("New"));
  for (const [id, text] of [
    ["a1", "One"],
    ["gone", "Lost"],
    ["q2", " "],
  ] as const) {
    const store = createSession(history);
    expect(await store.edit(stream, id, text, quiet)).toBe(false);
    expect(store.getSnapshot()).toEqual({ status: "idle", messages: history });
  }
  expect(stream).not.toHaveBeenCalled();
  const store = createSession(history);
  expect(await store.edit(stream, "q1", "", quiet)).toBe(true);
  expect(store.getSnapshot().messages[0]?.parts).toEqual([log]);
});
