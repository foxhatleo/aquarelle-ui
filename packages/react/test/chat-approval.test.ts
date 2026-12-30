import { expect, test, vi } from "vitest";

import type { ChatPart } from "../src/chat/parts.js";
import { createSession, type ChatStream, type Message, type StreamRequest } from "../src/chat/session.js";

type Status = Extract<ChatPart, { type: "tool" }>["status"];
const quiet = { onError: () => {} };
/** A tool with an ID and input of its own. It waits unless it has another status. */
const tool = (id: string, status: Status = "awaiting", more: object = {}): ChatPart =>
  ({
    type: "tool",
    id,
    name: `Delete ${id}`,
    approvalId: `op-${id}`,
    input: { station: id },
    status,
    ...more,
  }) as ChatPart;
/** What an application sends once a tool has run. It knows the tool by its ID. */
const done = (id: string, status: Exclude<Status, "awaiting"> = "success"): ChatPart => ({
  type: "tool",
  id,
  name: `Deleted ${id}`,
  status,
});
const approval = (id: string, approved: boolean) => ({
  approvalId: `op-${id}`,
  id,
  name: `Delete ${id}`,
  input: { station: id },
  approved,
});
type Script = (string | ChatPart | Error)[];
/** A stream that plays one script for each request. */
function server(...scripts: Script[]) {
  const requests: StreamRequest[] = [];
  const stream: ChatStream = async function* (request) {
    requests.push(request);
    for (const part of scripts[requests.length - 1] ?? []) {
      if (part instanceof Error) throw part;
      yield part;
    }
  };
  return { requests, stream };
}
const offline = new Error("offline");
const last = (store: ReturnType<typeof createSession>) => store.getSnapshot().messages.at(-1)!;
const statuses = (store: ReturnType<typeof createSession>) =>
  last(store).parts.flatMap((part) => (part.type === "tool" ? part.status : []));
const saved: Message[] = [
  { id: "q1", author: "user", parts: [{ type: "text", text: "Tidy up" }] },
  { id: "a1", author: "assistant", settings: { effort: "Low" }, parts: [tool("4"), tool("7")] },
];
/** Ask a question whose reply ends with waiting tools. */
async function ask(...scripts: Script[]) {
  const store = createSession([]);
  const { stream, requests } = server(...scripts);
  const asked = await store.send(stream, "Tidy up", { effort: "High" }, quiet);
  const decide = (id: string, approved: boolean) => store.decide(stream, `op-${id}`, approved, quiet);
  return { store, stream, requests, asked, decide };
}

test("an approved tool goes on in the same reply, with what the reader saw", async () => {
  const { store, requests, asked, decide } = await ask(["Let me look.", tool("4")], [done("4"), "Gone."]);
  expect(asked).toBe(true);
  expect(store.getSnapshot().status).toBe("awaiting");
  expect(last(store)).not.toHaveProperty("interrupted");
  const { id } = last(store);
  expect(await decide("4", true)).toBe(true);
  expect(store.getSnapshot().status).toBe("complete");
  expect(store.getSnapshot().messages).toHaveLength(2);
  expect(last(store)).toMatchObject({
    id,
    settings: { effort: "High" },
    parts: [
      { text: "Let me look." },
      // The record of the approval stays, whatever the application sends later.
      { name: "Deleted 4", status: "success", approvalId: "op-4", input: { station: "4" } },
      { text: "Gone." },
    ],
  });
  expect(requests).toHaveLength(2);
  expect(requests[0]).not.toHaveProperty("approvals");
  expect(requests[1]).toMatchObject({ prompt: "Tidy up", settings: { effort: "High" } });
  expect(requests[1]?.approvals).toEqual([approval("4", true)]);
  expect(requests[1]?.messages).toMatchObject([{ author: "user" }, { id, parts: [{}, { status: "pending" }] }]);
});

test("the last of two choices starts one request, and only the first choice on a tool counts", async () => {
  const { store, requests, decide } = await ask([tool("4"), tool("7")], [done("4"), "Done."]);
  expect(await decide("9", true)).toBe(false);
  expect(await decide("4", true)).toBe(true);
  expect(await decide("4", false)).toBe(false);
  expect(store.getSnapshot().status).toBe("awaiting");
  expect(statuses(store)).toEqual(["awaiting", "awaiting"]);
  expect(requests).toHaveLength(1);
  const [first, second] = [decide("7", false), decide("7", true)];
  expect(statuses(store)).toEqual(["pending", "denied"]);
  expect([await first, await second]).toEqual([true, false]);
  expect(requests).toHaveLength(2);
  expect(requests[1]?.approvals).toEqual([approval("4", true), approval("7", false)]);
  expect(statuses(store)).toEqual(["success", "denied"]);
  expect(await decide("4", true)).toBe(false);
});

test("a reply may stop at the denial, but not at an approved tool that never reported back", async () => {
  const denied = await ask([tool("4")], []);
  expect(await denied.decide("4", false)).toBe(true);
  expect(denied.store.getSnapshot()).toMatchObject({ status: "complete" });
  expect(statuses(denied.store)).toEqual(["denied"]);
  const silent = await ask([tool("4")], []);
  expect(await silent.decide("4", true)).toBe(false);
  expect(silent.store.getSnapshot()).toMatchObject({
    status: "failed",
    error: new Error("The reply ended while a tool was still in progress."),
  });
});

test.for<[string, Script]>([
  ["another tool still runs", [tool("4"), done("5", "pending")]],
  ["an approval ID is blank", [tool("4", "awaiting", { approvalId: " " })]],
  ["an approval ID is missing", [tool("4", "awaiting", { approvalId: undefined })]],
  ["a tool has no ID", [tool("4", "awaiting", { id: undefined })]],
  ["two tools share an approval ID", [tool("4"), tool("7", "awaiting", { approvalId: "op-4" })]],
])("a reply fails instead of waiting if %s", async ([, script]) => {
  const { store, asked } = await ask(script);
  expect(asked).toBe(false);
  expect(store.getSnapshot().status).toBe("failed");
  expect(statuses(store)).not.toContain("awaiting");
});

test("an approval ID counts once in a conversation, but a repeated reply may use it again", async () => {
  const again = [tool("4", "awaiting", { id: "other" })];
  const { store, stream, decide } = await ask(
    [tool("4")],
    [done("4"), "Gone."],
    again,
    [tool("4")],
    [done("4"), ...again],
  );
  await decide("4", true);
  expect(await store.send(stream, "Once more", undefined, quiet)).toBe(false);
  expect(store.getSnapshot().error).toEqual(new Error('The approval ID "op-4" is blank or already used.'));
  // Regenerate replaces the reply that had the ID. The application knows it and does not delete twice.
  const other = createSession(store.getSnapshot().messages.slice(0, 2));
  expect(await other.regenerate(stream, last(other).id, undefined, quiet)).toBe(true);
  expect(other.getSnapshot().status).toBe("awaiting");
  // One reply cannot ask twice for the same operation either.
  expect(await other.decide(stream, "op-4", true, quiet)).toBe(false);
  expect(other.getSnapshot().status).toBe("failed");
});

test("a reply can wait more than once, and each request has only its own choices", async () => {
  const { store, requests, decide } = await ask([tool("4")], [done("4"), tool("7")], [done("7"), "Both gone."]);
  await decide("4", true);
  expect(store.getSnapshot().status).toBe("awaiting");
  expect(await decide("7", true)).toBe(true);
  expect(requests.map(({ approvals }) => approvals?.map(({ id }) => id))).toEqual([undefined, ["4"], ["7"]]);
  expect(store.getSnapshot().messages).toHaveLength(2);
});

test("Retry asks again for a tool that did not report back, and keeps what is settled", async () => {
  const { store, stream, requests, decide } = await ask(
    [tool("4"), tool("7"), tool("9")],
    [done("4"), "Station 4 is", offline],
    [offline],
    [done("9"), "All tidy."],
  );
  await decide("4", true);
  await decide("7", false);
  expect(await decide("9", true)).toBe(false);
  expect(store.getSnapshot().status).toBe("failed");
  expect(last(store)).toMatchObject({ interrupted: true });
  for (let attempt = 0; attempt < 2; attempt++) {
    expect(statuses(store)).toEqual(["success", "denied", "failed"]);
    expect(await store.retry(stream, quiet)).toBe(true);
    expect(store.getSnapshot().status).toBe("awaiting");
    expect(last(store)).not.toHaveProperty("interrupted");
    expect(statuses(store)).toEqual(["success", "denied", "awaiting"]);
    // What had arrived stays until there is more.
    expect(last(store).parts.at(-1)).toEqual({ type: "text", text: "Station 4 is" });
    await decide("9", true);
  }
  // The same IDs every time, so the application can tell that it ran station 4 already.
  for (const { approvals } of requests.slice(1))
    expect(approvals).toEqual([approval("4", true), approval("7", false), approval("9", true)]);
  expect(store.getSnapshot().status).toBe("complete");
  expect(statuses(store)).toEqual(["success", "denied", "success"]);
  expect(last(store).parts.slice(3)).toEqual([{ type: "text", text: "All tidy." }]);
});

test("Retry repeats the request when every tool is settled", async () => {
  const { store, stream, requests, decide } = await ask([tool("4")], [offline], ["Kept."]);
  await decide("4", false);
  expect(store.getSnapshot().status).toBe("failed");
  expect(statuses(store)).toEqual(["denied"]);
  expect(await store.retry(stream, quiet)).toBe(true);
  expect(requests[2]?.approvals).toEqual([approval("4", false)]);
  expect(last(store).parts).toMatchObject([{ status: "denied" }, { text: "Kept." }]);
});

test("text of a broken continuation stays while a retry only asks again", async () => {
  const lost = { type: "text", text: "Station 4 is" };
  const script: Script[] = [[tool("4")], [done("4"), "Station 4 is", tool("7"), offline], [tool("7")]];
  const texts = (store: ReturnType<typeof createSession>) => last(store).parts.filter(({ type }) => type === "text");
  const { store, stream, requests, decide } = await ask(...script, [offline], [done("7"), "Both gone."]);
  await decide("4", true);
  await store.retry(stream, quiet);
  expect(store.getSnapshot().status).toBe("awaiting");
  // The new question about a tool takes the place of the old one.
  expect(statuses(store)).toEqual(["success", "awaiting"]);
  expect(texts(store)).toEqual([lost]);
  expect(
    createSession(JSON.parse(JSON.stringify(store.getSnapshot().messages)) as Message[]).getSnapshot().status,
  ).toBe("awaiting");
  await decide("7", true);
  expect(store.getSnapshot().status).toBe("failed");
  expect(texts(store)).toEqual([lost]);
  await store.retry(stream, quiet);
  await decide("7", true);
  expect(store.getSnapshot().status).toBe("complete");
  expect(texts(store)).toEqual([{ type: "text", text: "Both gone." }]);
  // The stream goes on from what counts, not from words that it has to write again.
  expect(
    requests
      .at(-1)
      ?.messages.at(-1)
      ?.parts.map(({ type }) => type),
  ).toEqual(["tool", "tool"]);
  expect(requests.at(-1)?.approvals).toEqual([approval("7", true)]);

  const denied = await ask(...script, []);
  await denied.decide("4", true);
  await denied.store.retry(denied.stream, quiet);
  expect(await denied.decide("7", false)).toBe(true);
  expect(denied.store.getSnapshot().status).toBe("complete");
  // Nothing more was said, so these words are still the ones that broke off.
  expect(last(denied.store)).toMatchObject({ interrupted: true });
  expect(texts(denied.store)).toEqual([lost]);
});

test("an edit that ends with a denial keeps the previous version", async () => {
  const history: Message[] = [
    { id: "q1", author: "user", parts: [{ type: "text", text: "First" }] },
    { id: "a1", author: "assistant", parts: [{ type: "text", text: "One" }] },
  ];
  const { stream } = server([tool("4")], [], [tool("4")]);
  const store = createSession(history);
  await store.edit(stream, "q1", "Tidy up", quiet);
  expect(store.canRestore()).toBe(true);
  await store.decide(stream, "op-4", false, quiet);
  expect(store.getSnapshot().status).toBe("complete");
  store.restore();
  expect(store.getSnapshot()).toEqual({ status: "idle", messages: history });
  // Going back while a tool waits leaves nothing to approve.
  await store.edit(stream, "q1", "Tidy up", quiet);
  store.restore();
  expect(await store.decide(stream, "op-4", true, quiet)).toBe(false);
  expect(store.getSnapshot()).toEqual({ status: "idle", messages: history });
});

test("nothing late reaches a reply whose continuation was stopped or replaced", async () => {
  for (const leave of ["stop", "setMessages"] as const) {
    const store = createSession([]);
    const gate = Promise.withResolvers<void>();
    const onError = vi.fn<(error: unknown) => void>();
    let signal: AbortSignal | undefined;
    const stream: ChatStream = async function* (request) {
      if (!request.approvals) return yield tool("4");
      signal = request.signal;
      yield "Working";
      await gate.promise;
      yield done("4");
      throw offline;
    };
    await store.send(stream, "Tidy up", undefined, { onError });
    const decided = store.decide(stream, "op-4", true, { onError });
    await expect.poll(() => store.getSnapshot().status).toBe("streaming");
    if (leave === "stop") store.stop();
    else store.setMessages([]);
    const before = store.getSnapshot();
    expect(signal?.aborted).toBe(true);
    gate.resolve();
    expect(await decided).toBe(false);
    expect(store.getSnapshot()).toBe(before);
    expect(onError).not.toHaveBeenCalled();
    expect(await store.decide(stream, "op-4", true, quiet)).toBe(false);
    if (leave === "setMessages") continue;
    // It may have run, so ask again. The ID tells the application.
    expect(statuses(store)).toEqual(["stopped"]);
    await store.retry(stream, quiet);
    expect(statuses(store)).toEqual(["awaiting"]);
  }
});

test.for(["edit", "regenerate"] as const)(
  "a stopped continuation writes nothing into the reply to %s",
  async (action) => {
    const gate = Promise.withResolvers<void>();
    const store = createSession(saved);
    const slow: ChatStream = async function* () {
      yield "Working";
      await gate.promise;
      yield done("4");
      yield "Late";
    };
    await store.decide(slow, "op-7", false, quiet);
    const decided = store.decide(slow, "op-4", true, quiet);
    await expect.poll(() => store.getSnapshot().status).toBe("streaming");
    store.stop();
    const next = Promise.withResolvers<void>();
    const fresh: ChatStream = async function* () {
      await next.promise;
      yield "New";
    };
    const started =
      action === "edit" ? store.edit(fresh, "q1", "Leave it", quiet) : store.regenerate(fresh, "a1", undefined, quiet);
    gate.resolve();
    expect(await decided).toBe(false);
    expect(store.getSnapshot().status).toBe("sending");
    next.resolve();
    expect(await started).toBe(true);
    expect(store.getSnapshot().messages).toHaveLength(2);
    expect(last(store).parts).toEqual([{ type: "text", text: "New" }]);
  },
);

test.for(["send", "edit", "regenerate", "stop"] as const)(
  "%s denies what still waits, and runs nothing",
  async (action) => {
    const { store, stream, requests, decide } = await ask([tool("4"), tool("7")], ["Next"]);
    await decide("4", true);
    const reply = last(store).id;
    if (action === "send") await store.send(stream, "Never mind", undefined, quiet);
    if (action === "edit") {
      const edited = store.edit(server([offline]).stream, store.getSnapshot().messages[0]!.id, "Leave it", quiet);
      expect(store.getSnapshot().messages).toHaveLength(1);
      await edited;
      store.restore();
    }
    if (action === "regenerate") {
      const failed = store.regenerate(server([offline]).stream, reply, undefined, quiet);
      expect(store.getSnapshot().status).toBe("sending");
      await failed;
    }
    if (action === "stop") store.stop();
    const tools = store.getSnapshot().messages.find(({ id }) => id === reply)?.parts;
    expect(tools).toMatchObject([{ status: "denied" }, { status: "denied" }]);
    expect(await decide("7", true)).toBe(false);
    expect(requests.every(({ approvals }) => !approvals)).toBe(true);
  },
);

test("Retry after stopping a waiting reply asks the question again", async () => {
  const { store, stream, requests } = await ask([tool("4")], ["Nothing to do."]);
  store.stop();
  expect(store.getSnapshot().status).toBe("stopped");
  expect(await store.retry(stream, quiet)).toBe(true);
  expect(requests[1]).toMatchObject({ prompt: "Tidy up" });
  expect(last(store).parts).toEqual([{ type: "text", text: "Nothing to do." }]);
});

test("a saved conversation that waits goes on after a reload, also as another conversation", async () => {
  const { stream, requests } = server(["Gone.", done("4"), done("7")]);
  const store = createSession(saved);
  expect(store.getSnapshot()).toEqual({ status: "awaiting", messages: saved });
  await store.decide(stream, "op-4", true, quiet);
  // A choice counts once its batch is sent. Until then, a copy that was saved asks for all of it again.
  const copy = createSession(JSON.parse(JSON.stringify(store.getSnapshot().messages)) as Message[]);
  await copy.decide(stream, "op-7", true, quiet);
  expect(copy.getSnapshot().status).toBe("awaiting");
  store.setMessages(store.getSnapshot().messages);
  await store.decide(stream, "op-7", true, quiet);
  expect(store.getSnapshot().status).toBe("awaiting");
  await store.decide(stream, "op-4", false, quiet);
  expect(requests).toMatchObject([
    { prompt: "Tidy up", settings: { effort: "Low" }, approvals: [approval("4", false), approval("7", true)] },
  ]);
});

test.for(["4", "7"])("a reload while another reply waits goes on as before (tool %s)", async (id) => {
  const store = createSession([
    saved[0]!,
    { ...saved[1]!, parts: [tool("4", "success"), { type: "text", text: "Gone." }] },
  ]);
  await store.regenerate(server([tool(id)]).stream, "a1", undefined, quiet);
  const reloaded = createSession(JSON.parse(JSON.stringify(store.getSnapshot().messages)) as Message[]);
  const requests = [];
  for (const session of [store, reloaded]) {
    expect(session.getSnapshot().status).toBe("awaiting");
    const next = server([done(id), "Tidy."]);
    await session.decide(next.stream, `op-${id}`, true, quiet);
    // The earlier reply was to be replaced, so it is neither sent nor kept.
    expect(session.getSnapshot().messages).toMatchObject([{ id: "q1" }, { parts: [{}, { text: "Tidy." }] }]);
    // Each session sends a request of its own.
    requests.push(next.requests.map((request) => ({ ...request, signal: undefined, idempotencyKey: "" })));
  }
  expect(requests[1]).toEqual(requests[0]);
  expect(requests[0]?.[0]?.messages).toHaveLength(2);
});

test("a saved conversation that waits without any question keeps all of its messages", async () => {
  const greeting: Message = { id: "a0", author: "assistant", parts: [{ type: "text", text: "Hello." }] };
  const store = createSession([greeting, saved[1]!]);
  const { stream } = server(["Tidy."]);
  await store.decide(stream, "op-4", false, quiet);
  await store.decide(stream, "op-7", false, quiet);
  expect(store.getSnapshot()).toMatchObject({ status: "complete", messages: [greeting, { id: "a1" }] });
});

test.for<[string, Message[]]>([
  ["a later question", [...saved, { id: "q2", author: "user", parts: [{ type: "text", text: "Hello?" }] }]],
  ["a tool that runs", [saved[0]!, { ...saved[1]!, parts: [tool("4"), done("7", "pending")] }]],
  ["an ID from an earlier reply", [{ ...saved[1]!, id: "a0", parts: [tool("4", "success")] }, ...saved]],
])("a saved conversation with %s waits for nobody", async ([, messages]) => {
  const store = createSession(messages);
  expect(store.getSnapshot().status).toBe("idle");
  expect(await store.decide(server().stream, "op-4", true, quiet)).toBe(false);
});

test("a complete reply stays until the one that waited has output", async () => {
  const history: Message[] = [saved[0]!, { id: "a1", author: "assistant", parts: [{ type: "text", text: "Tidy." }] }];
  const store = createSession(history);
  const { stream } = server([tool("4")], [offline], [done("4"), "Gone."]);
  await store.regenerate(stream, "a1", undefined, quiet);
  expect(store.getSnapshot()).toMatchObject({ status: "awaiting", messages: [{}, { id: "a1" }, { parts: [{}] }] });
  await store.decide(stream, "op-4", true, quiet);
  // What the reader approved stays visible, because it may have run.
  expect(store.getSnapshot().messages).toMatchObject([{}, { id: "a1" }, { parts: [{ status: "failed" }] }]);
  await store.retry(stream, quiet);
  await store.decide(stream, "op-4", true, quiet);
  expect(store.getSnapshot().messages).toMatchObject([{}, { parts: [{ status: "success" }, { text: "Gone." }] }]);
});
