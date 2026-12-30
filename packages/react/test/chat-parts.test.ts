import { expect, test, vi } from "vitest";

import type { ChatPart } from "../src/chat/parts.js";
import { createSession, type ChatStream } from "../src/chat/session.js";

const reply = (...parts: (string | ChatPart)[]): ChatStream =>
  async function* () {
    yield* parts;
  };
const last = (store: ReturnType<typeof createSession>) => store.getSnapshot().messages.at(-1);

test("consecutive reasoning becomes one part and later reasoning starts another", async () => {
  const store = createSession([]);
  const sent = store.send(
    reply(
      { type: "reasoning", text: "Compare " },
      { type: "reasoning", text: "both stations." },
      "South pier.",
      { type: "reasoning", text: "Check the log." },
      " It is 16 cm deep.",
    ),
    "Which is deepest?",
  );
  expect(await sent).toBe(true);
  expect(last(store)?.parts).toEqual([
    { type: "reasoning", text: "Compare both stations." },
    { type: "text", text: "South pier." },
    { type: "reasoning", text: "Check the log." },
    { type: "text", text: " It is 16 cm deep." },
  ]);
});

test.for<[string, (string | ChatPart)[]]>([
  ["only reasoning", [{ type: "reasoning", text: "Compare both stations." }]],
  ["reasoning and blank text", [{ type: "reasoning", text: "Compare both stations." }, "\n\n"]],
])("a reply with %s fails and says why", async ([, parts]) => {
  const store = createSession([]);
  const onError = vi.fn<(error: unknown) => void>();
  expect(await store.send(reply(...parts), "ask", undefined, { onError })).toBe(false);
  expect(store.getSnapshot().status).toBe("failed");
  expect(onError.mock.calls[0]?.[0]).toEqual(new Error("The reply ended without any text, code, citation or file."));
  // What the model thought stays readable, marked as broken off.
  expect(last(store)).toMatchObject({ author: "assistant", interrupted: true });
  expect(last(store)?.parts[0]).toMatchObject({ type: "reasoning" });
});

test("reasoning leaves an earlier reply in place, and a file replaces it", async () => {
  const store = createSession([]);
  const quiet = { onError: () => {} };
  await store.send(
    async function* () {
      yield "Most of the answer";
      throw new Error("offline");
    },
    "ask",
    undefined,
    quiet,
  );
  expect(await store.retry(reply({ type: "reasoning", text: "Hmm" }), quiet)).toBe(false);
  expect(last(store)).toMatchObject({ interrupted: true, parts: [{ type: "text", text: "Most of the answer" }] });
  expect(await store.retry(reply({ type: "file", name: "depths.csv", href: "#depths" }), quiet)).toBe(true);
  expect(store.getSnapshot().messages).toMatchObject([{ author: "user" }, { parts: [{ type: "file" }] }]);
});

test("a part with the ID of an earlier one takes its place", async () => {
  const store = createSession([]);
  await store.send(
    reply(
      { type: "data-chart", id: "1", data: { points: 2 } },
      { type: "data-map", id: "1", data: "North Jetty" },
      { type: "data-chart", id: "1", data: { points: 18 } },
      { type: "file", id: "1", name: "Preparing…" },
      { type: "file", id: "1", name: "depths.csv", href: "#depths" },
      { type: "data-chart", data: 1 },
      { type: "data-chart", data: 2 },
    ),
    "ask",
  );
  expect(store.getSnapshot().status).toBe("complete");
  expect(last(store)?.parts).toEqual([
    { type: "data-chart", id: "1", data: { points: 18 } },
    { type: "data-map", id: "1", data: "North Jetty" },
    { type: "file", id: "1", name: "depths.csv", href: "#depths" },
    { type: "data-chart", data: 1 },
    { type: "data-chart", data: 2 },
  ]);
});

test("tools keep their input and output for the application", async () => {
  const store = createSession([]);
  const input = { station: "South pier" };
  await store.send(
    reply(
      { type: "tool", id: "1", name: "Lookup", status: "pending", input },
      { type: "tool", id: "1", name: "Lookup", status: "success", input, output: [16] },
    ),
    "ask",
  );
  expect(last(store)?.parts).toEqual([
    { type: "tool", id: "1", name: "Lookup", status: "success", input, output: [16] },
  ]);
});
