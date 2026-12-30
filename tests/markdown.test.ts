import { expect, test } from "vitest";

import { steady } from "../apps/storybook/src/examples/markdown.js";
import type { ChatPart, StreamRequest } from "../packages/react/src/chat/index.js";

const request: StreamRequest = {
  reason: "send",
  idempotencyKey: "1",
  prompt: "",
  messages: [],
  signal: new AbortController().signal,
};
/** The whole text after each fragment that a reader sees. */
async function shown(fragments: Iterable<string | ChatPart>, error?: Error) {
  const steps: string[] = [];
  const parts: ChatPart[] = [];
  let text = "";
  const stream = steady(async function* () {
    yield* fragments;
    if (error) throw error;
  });
  try {
    for await (const part of stream(request)) {
      if (typeof part !== "string") parts.push(part);
      // The session skips an empty fragment as well.
      else if (part) steps.push((text += part));
    }
  } catch (caught) {
    expect(caught).toBe(error);
  }
  return { steps, text, parts };
}

test("nothing incomplete is shown, wherever the text is cut", async () => {
  for (const [source, ...incomplete] of [
    ["The **estuary** warmed.", /The \*+(\w+\**)?$/],
    ["See the [log](https://example.com/log) first.", /\[[^\]]*$/, /\]\([^)]*$/, /\]$/],
    ["Use `depth` here.", /`\w*$/],
    ["Stations:\n- North", /\n-\s*$/],
    ["Stations:\n1. North", /\n\d[.\s]*$/],
    ["## Findings\n\nText", /^#+\s*$/],
    ["- [ ] Check it", /^-[\s[\]]*$/],
    ["| a | b |\n|---|---|\n| Mill | 2 |", /^\| a \| b \|\n?$/, /-$/],
    ["```ts\nconst a = 1;\n```\nEnd", /^`+(ts?)?$/, /\n`+$/],
  ] as const) {
    const { steps, text } = await shown(source);
    expect(text).toBe(source);
    expect(steps.length).toBeGreaterThan(2);
    // The last step is the end of the reply, where everything counts as complete.
    for (const step of steps.slice(0, -1)) for (const mark of incomplete) expect(step).not.toMatch(mark);
  }
});

test("plain text and code arrive as fast as they come", async () => {
  expect((await shown("Deep")).steps).toEqual(["D", "De", "Dee", "Deep"]);
  expect((await shown("水深测量")).steps).toHaveLength(4);
  expect((await shown(["```\n", "a * b", " ** c", "\n```"])).steps.slice(0, 3)).toEqual([
    "```\n",
    "```\na * b",
    "```\na * b ** c",
  ]);
});

test("a literal mark does not hold up the rest of a long line", async () => {
  const rest = "The crew read the gauge each morning before the tide turned and wrote the depth down. ".repeat(4);
  for (const [mark, limit] of [
    ["5 * 3", 9],
    ["a _ b", 9],
    ["*.csv", 100],
    ["[0, 1)", 100],
    ["`depth", 100],
    ["*.csv, [0, 1) and **", 120],
    ["a very long name in **bold", 100],
  ] as const) {
    const source = `Compare ${mark} here. ${rest}`;
    const { steps, text } = await shown(source);
    expect(text).toBe(source);
    const longest = Math.max(...steps.map((step, i) => step.length - (steps[i - 1]?.length ?? 0)));
    expect(longest, mark).toBeLessThan(limit);
  }
  // The text after a literal mark is held as carefully as before.
  const { steps } = await shown(`Open *.csv files. ${rest} See **Heron Point** first.`);
  for (const step of steps.slice(0, -1)) expect(step).not.toMatch(/\*\*Heron[^*]*\*?$/);
});

test("a long address stays hidden until its link is complete", async () => {
  const address = "https://example.com/" + "station/".repeat(20);
  for (const source of [`See the [log](${address}) first.`, `See **[the log](${address})** first.`]) {
    const { steps, text } = await shown(source);
    expect(text).toBe(source);
    for (const step of steps) if (!step.includes(address + ")")) expect(step).toMatch(/^[Se th]*$/);
  }
});

test("marks without a counterpart, tools and a broken connection lose no text", async () => {
  const source = "5 * 3 and snake_case, *.ts and [open\nnext **line";
  expect((await shown(source)).text).toBe(source);
  expect((await shown([source], Error("Offline"))).text).toBe(source);
  const tool = { type: "tool", name: "Checked samples", status: "success" } as const;
  const { text, parts } = await shown(["Look **at", tool, " this"]);
  expect(text).toBe("Look **at this");
  expect(parts).toEqual([tool]);
});
