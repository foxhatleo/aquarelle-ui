import { expect, test } from "vitest";

import type { ChatAttachment } from "../src/chat/parts.js";
import { createSession, type ChatStream, type StreamRequest } from "../src/chat/session.js";

const quiet = { onError: () => {} };
const log: ChatAttachment = { type: "file", id: "log", name: "tide-log.csv", mediaType: "text/csv", href: "blob:1" };
const photo: ChatAttachment = { type: "file", id: "photo", name: "pier.png" };
function setup() {
  const requests: StreamRequest[] = [];
  let online = true;
  const stream: ChatStream = async function* (request) {
    requests.push(request);
    if (!online) throw new Error("offline");
    yield "Two files";
  };
  return { store: createSession([]), requests, stream, connect: (value: boolean) => void (online = value) };
}

test("files travel with the question, after its text", async () => {
  const { store, requests, stream } = setup();
  const files = [log, photo];
  expect(await store.send(stream, "Compare", undefined, quiet, files)).toBe(true);
  files.pop();
  const parts = [{ type: "text", text: "Compare" }, log, photo];
  expect(requests[0]).toMatchObject({ prompt: "Compare", attachments: [log, photo] });
  expect(requests[0]?.messages.at(-1)?.parts).toEqual(parts);
  expect(store.getSnapshot().messages[0]?.parts).toEqual(parts);
});

test("files can be sent without text, and nothing cannot", async () => {
  const { store, requests, stream } = setup();
  expect(await store.send(stream, " ", undefined, quiet, [])).toBe(false);
  expect(await store.send(stream, "", undefined, quiet, [photo])).toBe(true);
  expect(store.getSnapshot().messages[0]?.parts).toEqual([photo]);
  await store.send(stream, "Thanks", undefined, quiet, []);
  expect(requests).toHaveLength(2);
  expect(requests[1]).not.toHaveProperty("attachments");
});

test("a retry and an identical question send the same files, and other files ask again", async () => {
  const { store, requests, stream, connect } = setup();
  connect(false);
  await store.send(stream, "Compare", undefined, quiet, [log]);
  await store.retry(stream, quiet);
  // An application may build its list anew on every render.
  await store.send(stream, "Compare", undefined, quiet, [{ ...log }]);
  expect(store.getSnapshot().messages).toHaveLength(1);
  expect(requests.map(({ attachments }) => attachments)).toEqual([[log], [log], [log]]);
  // The upload has finished since, so the address is another one.
  const uploaded = { ...log, href: "https://files.example.org/log" };
  await store.send(stream, "Compare", undefined, quiet, [uploaded]);
  await store.send(stream, "Compare", undefined, quiet);
  expect(store.getSnapshot().messages.map(({ parts }) => parts.length)).toEqual([2, 2, 1]);
});
