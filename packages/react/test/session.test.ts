import { beforeEach, expect, test, vi } from "vitest";

import { createSession, type ChatStream, type Message } from "../src/chat/session.js";

// Each failure here is planned, and a session without onError logs it.
beforeEach(() => void vi.spyOn(console, "error").mockImplementation(() => {}));

test("stopped requests cannot write through a replacement", async () => {
  const store = createSession([]);
  const gate = Promise.withResolvers<void>();
  const started = Promise.withResolvers<void>();
  const first = store.send(async function* ({ signal }) {
    yield "partial";
    started.resolve();
    await gate.promise;
    expect(signal.aborted).toBe(true);
    yield "late";
  }, "hello");
  await started.promise;
  expect(
    await store.send(async function* () {
      yield "duplicate";
    }, "repeat"),
  ).toBe(false);
  store.stop();
  expect(store.getSnapshot().status).toBe("stopped");
  expect(store.getSnapshot().messages.at(-1)).toMatchObject({
    interrupted: true,
    parts: [{ type: "text", text: "partial" }],
  });
  expect(
    await store.retry(async function* () {
      yield "new";
    }),
  ).toBe(true);
  gate.resolve();
  await first;
  expect(store.getSnapshot().messages).toHaveLength(2);
  expect(store.getSnapshot().messages.at(-1)?.parts).toEqual([{ type: "text", text: "new" }]);
});
test("failed and empty replies retry with the original history", async () => {
  const store = createSession([]);
  const fail: ChatStream = () => {
    throw Error("offline");
  };
  expect(await store.send(fail, "ask")).toBe(false);
  expect(
    await store.retry(async function* () {
      yield "";
    }),
  ).toBe(false);
  expect(store.getSnapshot().status).toBe("failed");
  expect(
    await store.retry(async function* ({ messages }) {
      expect(messages).toHaveLength(1);
      yield "done";
    }),
  ).toBe(true);
});
test("streaming preserves completed turn identities and merges tool activity", async () => {
  const initial: Message[] = Array.from({ length: 200 }, (_, i) => ({ author: "user", id: "turn-" + i, parts: [] }));
  const store = createSession(initial);
  let changes = 0;
  store.subscribe(() => {
    if (store.getSnapshot().messages[100] !== initial[100]) changes++;
  });
  await store.send(async function* () {
    yield { type: "tool", id: "1", name: "search", status: "pending" };
    yield { type: "tool", id: "1", name: "search", status: "success" };
    for (let i = 0; i < 2000; i++) yield "x";
  }, "next");
  expect(changes).toBe(0);
  expect(store.getSnapshot().messages.at(-1)?.parts).toHaveLength(2);
});

test("resubmitting a failed draft retries without duplicating the question", async () => {
  const store = createSession([]);
  await store.send(async function* () {
    yield "";
  }, "depth");
  await store.send(async function* () {
    yield "16 cm";
  }, "depth");
  expect(store.getSnapshot().messages.map((message) => message.author)).toEqual(["user", "assistant"]);
});

test("each turn and its retry use the submitted settings, even if the next draft changes", async () => {
  const settings = { model: "Atlas", effort: "High", citations: true };
  const store = createSession([]);
  const seen: unknown[] = [];
  await store.send(
    async function* (request) {
      seen.push(request.settings);
      yield "unfinished";
      throw new Error("offline");
    },
    "ask",
    settings,
  );
  settings.effort = "Low";
  await store.retry(async function* (request) {
    seen.push(request.settings);
    yield "done";
  });
  const original = { ...settings, effort: "High" };
  expect(seen).toEqual([original, original]);
  expect(store.getSnapshot().messages.map((message) => message.settings)).toEqual([original, original]);
  await store.send(
    async function* () {
      yield "new";
    },
    "next",
    settings,
  );
  expect(store.getSnapshot().messages.at(-1)?.settings).toEqual(settings);
  expect(store.getSnapshot().messages[1]?.settings).toEqual(original);
});

test("errors retain an incomplete turn after a later successful request", async () => {
  const store = createSession([]);
  await store.send(async function* () {
    yield { type: "tool", name: "Lookup", status: "pending" };
    yield "The depth was";
    throw new Error("offline");
  }, "first");
  await store.send(async function* () {
    yield "done";
  }, "next");
  expect(store.getSnapshot().messages[1]).toMatchObject({
    interrupted: true,
    parts: [{ status: "failed" }, { text: "The depth was" }],
  });
});

test("stopping a pending tool settles it, and a stream ending with pending work is incomplete", async () => {
  const store = createSession([]);
  const request = store.send(async function* () {
    yield { type: "tool", name: "Lookup", status: "pending" };
    store.stop();
  }, "first");
  expect(await request).toBe(false);
  expect(store.getSnapshot().messages.at(-1)?.parts[0]).toMatchObject({ status: "stopped" });
  expect(
    await store.retry(async function* () {
      yield { type: "tool", name: "Lookup", status: "pending" };
    }),
  ).toBe(false);
  expect(store.getSnapshot().messages.at(-1)?.parts[0]).toMatchObject({ status: "failed" });
});

test("an unnamed tool ID can settle a single matching pending call", async () => {
  const store = createSession([]);
  expect(
    await store.send(async function* () {
      yield { type: "tool", name: "Lookup", status: "pending" };
      yield { type: "tool", name: "Lookup", status: "success" };
      yield "done";
    }, "ask"),
  ).toBe(true);
  expect(store.getSnapshot().messages.at(-1)?.parts).toMatchObject([{ status: "success" }, { text: "done" }]);
});
