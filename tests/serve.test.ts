import { setTimeout as wait } from "node:timers/promises";

import { afterEach, expect, test, vi } from "vitest";

import { serve } from "../scripts/serve.mjs";

vi.mock("node:timers/promises", { spy: true });
const answers = `
  const port = Number(process.argv.at(-1));
  require("node:http").createServer((_, reply) => reply.end("ready")).listen(port, "127.0.0.1");
`;
const run = (script: string, check: (url: string) => Promise<unknown>) =>
  serve(process.execPath, ["-e", script, "--"], { stdio: "ignore" }, check);

afterEach(() => vi.restoreAllMocks());

test.each(["ECONNREFUSED", "ECONNRESET", "EPIPE", "UND_ERR_SOCKET"])(
  "a server that drops the first connection with %s is asked again",
  async (code) => {
    const cause = Object.assign(new Error(`write ${code}`), { code });
    const fetch = vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new TypeError("fetch failed", { cause }));
    expect(await run(answers, async (url) => (await globalThis.fetch(url)).text())).toBe("ready");
    expect(fetch.mock.calls.length).toBeGreaterThan(2);
  },
);

test("a server that exits is reported at once, and a failing check only once", async () => {
  const check = vi.fn().mockRejectedValue(new Error("Broken page"));
  await expect(run("process.exit(1)", check)).rejects.toThrow("Preview exited unexpectedly");
  expect(check).not.toHaveBeenCalled();
  await expect(run(answers, check)).rejects.toThrow("Broken page");
  expect(check).toHaveBeenCalledTimes(1);
});

test.each([
  ["an answer", () => Promise.resolve(new Response(null, { status: 500 })), "Preview answered 500"],
  ["a refusal", () => Promise.reject(new TypeError("fetch failed")), "fetch failed"],
])("a server that never becomes ready is reported with its last reply, %s", async (_, last, message) => {
  vi.mocked(wait).mockResolvedValue(undefined);
  const fetch = vi.spyOn(globalThis, "fetch").mockImplementation(last);
  fetch.mockRejectedValueOnce(new TypeError("connect ECONNREFUSED"));
  fetch.mockResolvedValueOnce(new Response(null, { status: 404 }));
  const error: unknown = await run(answers, vi.fn()).catch((reason: unknown) => reason);
  expect(error).toMatchObject({ message: expect.stringContaining("Could not reach"), cause: { message } });
});
