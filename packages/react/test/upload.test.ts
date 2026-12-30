import { expect, test } from "vitest";

import { createUploads, type Upload } from "../src/forms/uploads.js";
test("late upload progress and completion cannot corrupt a retry or reset", async () => {
  const queue = createUploads();
  const attempts: Parameters<Upload>[1][] = [];
  const gate = Promise.withResolvers<void>();
  const send: Upload = async (_, task) => {
    attempts.push(task);
    await gate.promise;
  };
  queue.add([new File(["sample"], "test.csv")], send);
  queue.cancel("0");
  expect(attempts[0]?.signal.aborted).toBe(true);
  queue.retry("0", send);
  attempts[1]?.report(32);
  attempts[0]?.report(87);
  expect(queue.getSnapshot()[0]).toMatchObject({ progress: 32, status: "uploading" });
  queue.reset();
  expect(attempts[1]?.signal.aborted).toBe(true);
  gate.resolve();
  await gate.promise;
  expect(queue.getSnapshot()).toEqual([]);
});

test("reject a file before transfer, remove it independently and ignore late updates from a removed file", () => {
  const queue = createUploads();
  const attempts: Parameters<Upload>[1][] = [];
  const send: Upload = async (_, task) => {
    attempts.push(task);
  };
  queue.add([new File([], "empty.csv"), new File(["1"], "sample.csv")], send, (file) =>
    file.size ? undefined : "This file is empty.",
  );
  expect(queue.getSnapshot()[0]).toMatchObject({ status: "failed", validationError: "This file is empty." });
  queue.retry("0", send);
  expect(attempts).toHaveLength(1);
  queue.remove("0");
  expect(queue.getSnapshot().map((item) => item.file.name)).toEqual(["sample.csv"]);
  expect(attempts[0]?.signal.aborted).toBe(false);
  queue.remove("1");
  expect(attempts[0]?.signal.aborted).toBe(true);
  attempts[0]?.report(90);
  expect(queue.getSnapshot()).toEqual([]);
});

test("a failed upload keeps its error until it starts again", async () => {
  const queue = createUploads();
  const error = Error("The server limit is 10 MB.");
  const results = [Promise.reject(error), new Promise<void>(() => {})];
  const send: Upload = () => results.shift()!;
  queue.add([new File(["1"], "sample.csv")], send);
  await expect.poll(() => queue.getSnapshot()[0]?.status).toBe("failed");
  expect(queue.getSnapshot()[0]?.error).toBe(error);
  queue.retry("0", send);
  expect(queue.getSnapshot()[0]).toMatchObject({ status: "uploading", error: undefined });
});

/** Transfers that the test ends by file name. */
function transfers() {
  const started: string[] = [];
  const tasks = new Map<string, Parameters<Upload>[1] & { finish: () => void; fail: (error: unknown) => void }>();
  const send: Upload = ({ name }, task) =>
    new Promise((finish, fail) => {
      started.push(name);
      tasks.set(name, { ...task, finish, fail });
    });
  return { started, tasks, send };
}
const files = (count: number) => Array.from({ length: count }, (_, i) => new File(["1"], String(i)));

test("a folder uploads three files at a time in the order they were added", async () => {
  const queue = createUploads();
  const { started, tasks, send } = transfers();
  const active = () => queue.getSnapshot().filter(({ status }) => status === "uploading").length;
  let peak = 0;
  queue.subscribe(() => (peak = Math.max(peak, active())));
  queue.add(files(40), send);
  expect(started).toEqual(["0", "1", "2"]);
  expect(queue.getSnapshot()[3]).toMatchObject({ status: "queued", progress: 0 });

  // Every way to leave the queue makes room for the next file.
  tasks.get("1")!.finish();
  await expect.poll(() => started).toEqual(["0", "1", "2", "3"]);
  tasks.get("0")!.fail("offline");
  await expect.poll(() => started.at(-1)).toBe("4");
  queue.cancel("2");
  expect(started.at(-1)).toBe("5");
  queue.remove("3");
  expect(started.at(-1)).toBe("6");
  // A retry waits behind the files that were there first.
  queue.retry("0", send);
  expect(queue.getSnapshot()[0]).toMatchObject({ status: "queued", error: undefined });

  for (let i = 4; i < 40; i++) {
    await expect.poll(() => tasks.has(String(i))).toBe(true);
    tasks.get(String(i))!.finish();
  }
  await expect.poll(() => started.length).toBe(41);
  expect(started).toEqual([...files(40).map(({ name }) => name), "0"]);
  tasks.get("0")!.finish();
  await expect.poll(active).toBe(0);
  expect(peak).toBe(3);
});

test("a waiting file that is cancelled, removed or reset never starts", () => {
  const queue = createUploads();
  const { started, tasks, send } = transfers();
  queue.add(files(8), send);
  queue.cancel("3");
  expect(queue.getSnapshot()[3]?.status).toBe("cancelled");
  queue.remove("4");
  queue.cancel("0");
  expect(started).toEqual(["0", "1", "2", "5"]);
  queue.reset();
  expect(started).toHaveLength(4);
  expect([...tasks.values()].map(({ signal }) => signal.aborted)).toEqual([true, true, true, true]);
  expect(queue.getSnapshot()).toEqual([]);
});

test("the limit can change while files wait and never stops the queue", () => {
  const queue = createUploads();
  const { started, send } = transfers();
  queue.setLimit(0);
  queue.add(files(9), send);
  expect(started).toHaveLength(1);
  queue.setLimit(5);
  expect(started).toHaveLength(5);
  queue.setLimit(Number.POSITIVE_INFINITY);
  expect(started).toHaveLength(9);
});

test("progress is published once per whole percent", () => {
  const queue = createUploads();
  const { tasks, send } = transfers();
  queue.add(files(1), send);
  const seen: number[] = [];
  queue.subscribe(() => seen.push(queue.getSnapshot()[0]!.progress));
  for (const percent of [0, 0.2, 12.1, 12.2, 12.4, 13, 13]) tasks.get("0")!.report(percent);
  expect(seen).toEqual([12, 13]);
});
