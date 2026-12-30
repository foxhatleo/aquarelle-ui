import { afterEach, expect, test, vi } from "vitest";

import { createSession, type ChatStream } from "../src/chat/session.js";

const reply: ChatStream = async function* () {
  yield "South pier";
};
const ids = (store: ReturnType<typeof createSession>) => store.getSnapshot().messages.map(({ id }) => id);
afterEach(() => vi.unstubAllGlobals());

test.each([
  ["with randomUUID", undefined],
  ["on an insecure origin without it", {}],
])("messages of separate conversations never share an ID %s", async (_, replacement) => {
  if (replacement) vi.stubGlobal("crypto", replacement);
  const stores = [createSession([]), createSession([])];
  for (const store of stores) {
    await store.send(reply, "ask");
    await store.send(reply, "ask again");
  }
  const all = stores.flatMap(ids);
  expect(all).toHaveLength(8);
  expect(new Set(all).size).toBe(8);
  for (const id of all) expect(id.length).toBeGreaterThan(8);
});

test("a retry sends the ID of the original question and gives the reply a new one", async () => {
  let count = 0;
  const options = { generateId: () => `message-${++count}`, onError: () => {} };
  const store = createSession([]);
  const sent: (string | undefined)[] = [];
  const attempt = (fails: boolean): ChatStream =>
    async function* ({ messages }) {
      sent.push(messages.at(-1)?.id);
      yield "South pier";
      if (fails) throw new Error("offline");
    };
  await store.send(attempt(true), "ask", undefined, options);
  expect(ids(store)).toEqual(["message-1", "message-2"]);
  await store.retry(attempt(true), options);
  await store.send(attempt(false), "ask", undefined, options);
  expect(sent).toEqual(["message-1", "message-1", "message-1"]);
  expect(ids(store)).toEqual(["message-1", "message-4"]);
});
