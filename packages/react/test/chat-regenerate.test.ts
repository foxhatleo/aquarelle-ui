import { expect, test, vi } from "vitest";

import type { ChatPart } from "../src/chat/parts.js";
import { createSession, type ChatStream, type Message, type StreamRequest } from "../src/chat/session.js";

const quiet = { onError: () => {} };
const log: ChatPart = { type: "file", id: "log", name: "tide-log.csv" };
const history: Message[] = [
  { id: "q1", author: "user", parts: [{ type: "text", text: "First" }] },
  { id: "a1", author: "assistant", parts: [{ type: "text", text: "One" }] },
  { id: "q2", author: "user", settings: { effort: "High" }, parts: [{ type: "text", text: "Second" }, log] },
  { id: "a2", author: "assistant", parts: [{ type: "text", text: "Two" }] },
];
const lookup = (status: "pending" | "success"): ChatPart => ({ type: "tool", id: "1", name: "Lookup", status });
const reply = (...parts: (string | ChatPart)[]): ChatStream =>
  async function* () {
    yield* parts;
  };
const offline: ChatStream = () => {
  throw new Error("offline");
};

test("another reply takes the place of the last one, with the current settings and the files of its question", async () => {
  const store = createSession(history);
  const requests: StreamRequest[] = [];
  const stream: ChatStream = async function* (request) {
    requests.push(request);
    yield "Zwei";
  };
  expect(await store.regenerate(stream, "a2", { effort: "Low" }, quiet)).toBe(true);
  expect(requests).toMatchObject([{ prompt: "Second", attachments: [log], settings: { effort: "Low" } }]);
  expect(requests[0]?.messages).toEqual(history.slice(0, 3));
  const { messages, status } = store.getSnapshot();
  expect(status).toBe("complete");
  expect(messages.slice(0, 3)).toEqual(history.slice(0, 3));
  // The question keeps its object, so it does not render again.
  expect(messages[2]).toBe(history[2]);
  expect(messages[3]).toMatchObject({ settings: { effort: "Low" }, parts: [{ text: "Zwei" }] });
  expect(messages[3]?.id).not.toBe("a2");
});

test.for<[string, ChatStream]>([
  ["fails at once", offline],
  ["only reasons", reply({ type: "reasoning", text: "Hmm" })],
  [
    "breaks off after a tool",
    async function* () {
      yield lookup("pending");
      throw new Error("offline");
    },
  ],
])("a complete reply stays as it was through attempts that %s", async ([, stream]) => {
  const store = createSession(history);
  expect(await store.regenerate(stream, "a2", undefined, quiet)).toBe(false);
  for (let attempt = 0; attempt < 2; attempt++) {
    expect(store.getSnapshot().status).toBe("failed");
    expect(store.getSnapshot().messages).toEqual(history);
    await store.retry(stream, quiet);
  }
  expect(await store.retry(reply("Zwei"), quiet)).toBe(true);
  expect(store.getSnapshot().messages).toHaveLength(4);
  expect(store.getSnapshot().messages[3]?.parts).toEqual([{ type: "text", text: "Zwei" }]);
});

test("stopping before the new reply has output returns the complete one", async () => {
  const store = createSession(history);
  const stopped = store.regenerate(
    async function* () {
      yield lookup("pending");
      store.stop();
    },
    "a2",
    undefined,
    quiet,
  );
  expect(await stopped).toBe(false);
  expect(store.getSnapshot()).toEqual({ status: "stopped", messages: history });
});

test("a complete reply of only tools stays until another one is complete too", async () => {
  const start = [history[0]!, { id: "a1", author: "assistant", parts: [lookup("success")] } as const];
  const store = createSession(start);
  await store.regenerate(
    async function* () {
      yield lookup("pending");
      throw new Error("offline");
    },
    "a1",
    undefined,
    quiet,
  );
  expect(store.getSnapshot().messages).toEqual(start);
  expect(await store.retry(reply(lookup("pending"), lookup("success")), quiet)).toBe(true);
  expect(store.getSnapshot().messages).toHaveLength(2);
  expect(store.getSnapshot().messages[1]?.id).not.toBe("a1");
});

test("only the last reply, after its question and while nothing runs, can be replaced", async () => {
  const welcome: Message = { id: "welcome", author: "assistant", parts: [{ type: "text", text: "Hello" }] };
  const stream = vi.fn<ChatStream>(reply("New"));
  for (const [messages, id] of [
    [history, "a1"],
    [history, "q2"],
    [[welcome], "welcome"],
    [[...history, welcome], "welcome"],
    [[], "a1"],
  ] as const)
    expect(await createSession(messages).regenerate(stream, id, undefined, quiet)).toBe(false);
  const store = createSession(history);
  const open = store.send(async function* ({ signal }) {
    yield "Three";
    await new Promise<void>((resolve) => signal.addEventListener("abort", () => resolve()));
  }, "Third");
  expect(await store.regenerate(stream, store.getSnapshot().messages.at(-1)!.id, undefined, quiet)).toBe(false);
  store.stop();
  await open;
  expect(stream).not.toHaveBeenCalled();
});

test("setting the messages ends the running reply, and nothing of it arrives later", async () => {
  const store = createSession([]);
  const gate = Promise.withResolvers<void>();
  const onError = vi.fn<(error: unknown) => void>();
  let signal: AbortSignal | undefined;
  const sent = store.send(
    async function* (request) {
      signal = request.signal;
      yield "Old";
      await gate.promise;
      yield "Late";
      throw new Error("late");
    },
    "ask",
    undefined,
    { onError },
  );
  await expect.poll(() => store.getSnapshot().status).toBe("streaming");
  store.setMessages(history);
  expect(signal?.aborted).toBe(true);
  gate.resolve();
  expect(await sent).toBe(false);
  expect(store.getSnapshot()).toEqual({ status: "idle", messages: history });
  expect(onError).not.toHaveBeenCalled();
  // The old question is not offered again, neither by Retry nor by asking the same.
  expect(await store.retry(reply("Old"), quiet)).toBe(false);
  expect(await store.send(reply("New"), "ask", undefined, quiet)).toBe(true);
  expect(store.getSnapshot().messages).toHaveLength(6);
});

test("setting the messages after a failure forgets the failure", async () => {
  const store = createSession([]);
  await store.send(offline, "ask", undefined, quiet);
  store.setMessages([]);
  expect(store.getSnapshot()).toEqual({ status: "idle", messages: [] });
  expect(await store.retry(reply("Old"), quiet)).toBe(false);
});
