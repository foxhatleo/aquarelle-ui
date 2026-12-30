import { expect, onTestFinished, test, vi } from "vitest";

import { createSession, type ChatStream, type StreamRequest } from "../src/chat/session.js";

const reply: ChatStream = async function* () {
  yield "South pier";
};
function broken(error: unknown): ChatStream {
  return async function* () {
    yield "South";
    throw error;
  };
}
function watchConsole() {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  onTestFinished(() => log.mockRestore());
  return log;
}

test("a stream's error reaches the session and onError once, and the next run clears it", async () => {
  const log = watchConsole();
  const store = createSession([]);
  const error = new TypeError("cannot read 429 of undefined");
  const seen: [unknown, StreamRequest, unknown][] = [];
  const onError = (reason: unknown, request: StreamRequest) => {
    seen.push([reason, request, store.getSnapshot().status]);
  };
  expect(await store.send(broken(error), "ask", { effort: "High" }, { onError })).toBe(false);
  expect(store.getSnapshot()).toMatchObject({ status: "failed", error });
  expect(seen).toEqual([[error, expect.objectContaining({ prompt: "ask", settings: { effort: "High" } }), "failed"]]);
  const later: unknown[] = [];
  store.subscribe(() => later.push(store.getSnapshot()));
  expect(await store.retry(reply, { onError })).toBe(true);
  expect(later.length).toBeGreaterThan(1);
  for (const snapshot of later) expect(snapshot).not.toHaveProperty("error");
  expect(seen).toHaveLength(1);
  expect(log).not.toHaveBeenCalled();
});

test("an error without a handler is logged", async () => {
  const log = watchConsole();
  const error = new Error("offline");
  const store = createSession([]);
  await store.send(broken(error), "ask");
  await store.retry(() => {
    throw error;
  });
  expect(log.mock.calls).toEqual([[error], [error]]);
});

test("stopping a reply reports nothing, even if its stream then throws", async () => {
  const log = watchConsole();
  const onError = vi.fn<() => void>();
  const store = createSession([]);
  const stopped: ChatStream = async function* ({ signal }) {
    yield "South";
    store.stop();
    signal.throwIfAborted();
  };
  await store.send(stopped, "ask", undefined, { onError });
  await store.retry(stopped);
  expect(store.getSnapshot().status).toBe("stopped");
  expect(store.getSnapshot()).not.toHaveProperty("error");
  expect(onError).not.toHaveBeenCalled();
  expect(log).not.toHaveBeenCalled();
});

test("a reply that ends too early explains what is missing", async () => {
  const errors: unknown[] = [];
  const options = { onError: (error: unknown) => errors.push(error) };
  const store = createSession([]);
  await store.send(async function* () {}, "ask", undefined, options);
  await store.retry(async function* () {
    yield { type: "tool", name: "Lookup", status: "pending" };
  }, options);
  expect(errors).toEqual([
    new Error("The reply ended without any text, code, citation or file."),
    new Error("The reply ended while a tool was still in progress."),
  ]);
  expect(store.getSnapshot().error).toBe(errors[1]);
});
