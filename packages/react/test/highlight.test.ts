import { afterEach, expect, test, vi } from "vitest";

import { createPainter, highlightable, longestSource, paintInSteps } from "../src/code/highlight.js";
import { grammars, languageOf } from "../src/code/languages.js";
import type { CodeToken } from "../src/code/tokens.js";
import { highlightCode } from "../src/ssr.js";
import { samples } from "./code-samples.js";

const text = (tokens: readonly CodeToken[]) => tokens.map((token) => token.text).join("");
/** The tone of every character, so that where tokens begin does not matter. */
const tones = (tokens: readonly CodeToken[]) =>
  tokens.flatMap(({ text: piece, tone = "plain" }) => Array.from(piece, (character) => character + tone));
afterEach(() => vi.restoreAllMocks());

for (const [language, { source, tones: expected }] of Object.entries(samples))
  test(`${language} keeps its source and colors its words`, { timeout: 30000 }, async () => {
    const tokens = await highlightCode(source, language);
    expect(text(tokens)).toBe(source);
    for (const [word, tone] of Object.entries(expected)) {
      const found = tokens.filter((token) => token.text.trim() === word).map((token) => token.tone);
      expect.soft(found, word).toContain(tone);
    }
  });

test("a clock that runs away leaves no word plain", async () => {
  const { source } = samples.TypeScript!;
  const expected = tones(await highlightCode(source, "ts"));
  let now = Date.now();
  vi.spyOn(Date, "now").mockImplementation(() => (now += 1000));
  expect(tones(await highlightCode(source, "ts"))).toEqual(expected);
});

test("every language has a sample", () => {
  expect(new Set(Object.keys(samples).map(languageOf))).toEqual(new Set(Object.keys(grammars)));
});

test("a language goes by its usual names in any case", () => {
  const names = {
    typescript: ["ts", "TypeScript", " TS ", "mts"],
    tsx: ["tsx", "TSX"],
    javascript: ["js", "JavaScript", "jsx", "mjs"],
    python: ["py", "Python"],
    ruby: ["rb"],
    bash: ["sh", "shell", "Bash", "zsh"],
    yaml: ["yml"],
    xml: ["svg"],
    cpp: ["C++", "cpp"],
    csharp: ["C#", "cs"],
    markdown: ["md"],
    rust: ["rs"],
    go: ["golang"],
    kotlin: ["kt"],
  };
  for (const [language, labels] of Object.entries(names))
    for (const label of labels) expect(languageOf(label), label).toBe(language);
  for (const label of [
    undefined,
    "",
    " ",
    "CSV",
    "plain",
    "text",
    "constructor",
    "__proto__",
    "type script",
    5,
    null,
    {},
  ])
    expect(languageOf(label), String(label)).toBeUndefined();
});

test("line breaks of every kind stay as they are", async () => {
  for (const source of ["", "\n", "\r\n", "let a;", "let a;\n", "\n\nlet a;\n\n", "/* a\r\n b */\r\nlet c;\r\n"]) {
    const tokens = await highlightCode(source, "ts");
    expect(text(tokens)).toBe(source);
  }
  // A keyword at the end of a line has to be found in both.
  const unix = "for file in *.csv; do\n  echo a # name\ndone\n";
  const visible = (tokens: readonly CodeToken[]) => tones(tokens).filter((entry) => !/^[\r\n]/.test(entry));
  const windows = await highlightCode(unix.replaceAll("\n", "\r\n"), "bash");
  expect(visible(windows)).toEqual(visible(await highlightCode(unix, "bash")));
});

test("code in an unknown language or over the limit loads nothing", async () => {
  const loaders = Object.keys(grammars).map((name) => vi.spyOn(grammars, name as keyof typeof grammars));
  const long = "let a;\n".repeat(Math.ceil(longestSource / 7) + 1);
  for (const [source, language] of [
    ["a,b", "CSV"],
    ["let a;", undefined],
    [long, "ts"],
  ] as const)
    expect(await highlightCode(source, language)).toEqual([{ text: source }]);
  for (const loader of loaders) expect(loader).not.toHaveBeenCalled();
  expect(highlightable("x".repeat(longestSource), "ts")).toBe("typescript");
  expect(highlightable("x".repeat(longestSource + 1), "ts")).toBeUndefined();
});

test("a very long line stays plain and the others keep their colors", async () => {
  const line = `const a = "${"x".repeat(3000)}";`;
  const tokens = await highlightCode(`let b;\n${line}\nlet c;`, "ts");
  expect(text(tokens)).toContain(line);
  expect(tokens.filter((token) => token.tone === "keyword")).toHaveLength(2);
});

test("a grammar that has no time left stops early and ends with the same colors", async () => {
  // Patterns that an earlier test translated would need no time.
  vi.resetModules();
  const { createGrammar } = await import("../src/code/grammar.js");
  const { source } = samples.Kotlin!;
  const module = (await grammars.kotlin()).default;
  const [slow, fast] = [createGrammar(module), createGrammar(module)];
  let before: object | undefined;
  let tries = 0;
  const lines = source.split("\n");
  const sliced = lines.map((line) => {
    // The deadline has passed, so each try gets one pattern further.
    for (;;) {
      tries++;
      const result = slow.read(line, before, performance.now() - 1);
      if (!result) continue;
      before = result.after;
      return result.tokens;
    }
  });
  expect(tries).toBeGreaterThan(lines.length);
  expect(sliced).toEqual(createPainter(fast).paint(lines, Infinity).tokens);
});

test("a growing source reads its new lines only, and a changed one starts at the change", () => {
  const read: string[] = [];
  const painter = createPainter({
    read: (line) => {
      read.push(line);
      return { tokens: [{ text: line }], after: {} };
    },
  });
  const paint = (...lines: string[]) => {
    read.length = 0;
    const painted = painter.paint(lines, Infinity);
    expect(painted.tokens.map(text)).toEqual(lines);
    return { painted, read: [...read] };
  };
  const first = paint("a", "b", "c");
  const second = paint("a", "b", "cd", "e");
  expect(second.read).toEqual(["cd", "e"]);
  // Equal lines keep their tokens, so React has nothing to render for them. An earlier result never changes.
  expect(second.painted.tokens[1]).toBe(first.painted.tokens[1]);
  expect(first.painted.tokens.map(text)).toEqual(["a", "b", "c"]);
  expect(paint("a", "x", "cd").read).toEqual(["x", "cd"]);
  expect(paint("a", "x", "cd").read).toEqual([]);
  expect(paint("a").read).toEqual([]);
});

test("a grammar that fails leaves the lines from there on plain", () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const painter = createPainter({
    read: (line) => {
      if (line === "b") throw new Error("Unknown pattern");
      return { tokens: [{ text: line, tone: "string" }], after: undefined };
    },
  });
  expect(painter.paint(["a", "b", "c"], Infinity)).toEqual({ tokens: [[{ text: "a", tone: "string" }]], done: true });
  painter.paint(["a", "b", "c", "d"], Infinity);
  expect(log).toHaveBeenCalledTimes(1);
});

test("work that takes long leaves room for other tasks, and stops when it is no longer wanted", async () => {
  let time = 0;
  vi.spyOn(performance, "now").mockImplementation(() => time);
  let longest = 0;
  let steps = 0;
  let begun = 0;
  const painter = createPainter({
    read: (line) => {
      time += 3;
      longest = Math.max(longest, time - begun);
      return { tokens: [{ text: line }], after: undefined };
    },
  });
  const lines = Array.from({ length: 100 }, (_, i) => String(i));
  const painted = await paintInSteps(painter, lines, () => {
    steps++;
    begun = time;
    return false;
  });
  expect(painted!.tokens.map(text)).toEqual(lines);
  expect(steps).toBeGreaterThan(20);
  expect(longest).toBeLessThanOrEqual(12);
  expect(await paintInSteps(painter, ["new"], () => true)).toBeUndefined();
});

test("a failed download leaves the code plain, is logged once and is tried again later", async () => {
  vi.resetModules();
  const fresh = await import("../src/code/highlight.js");
  const { grammars: loaders } = await import("../src/code/languages.js");
  vi.useFakeTimers({ toFake: ["Date"] });
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const offline = new Error("offline");
  const swift = vi.spyOn(loaders, "swift").mockRejectedValue(offline);
  const go = vi.spyOn(loaders, "go").mockRejectedValue(offline);
  try {
    expect(await fresh.highlightCode("let a = 1", "swift")).toEqual([{ text: "let a = 1" }]);
    expect(await fresh.highlightCode("var a = 1", "go")).toEqual([{ text: "var a = 1" }]);
    expect(log).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledWith(expect.stringMatching(/^CodeBlock: /), offline);
    // A page with many blocks must not ask again for each.
    expect(await fresh.load("swift")).toBeUndefined();
    expect(swift).toHaveBeenCalledTimes(1);
    swift.mockRestore();
    go.mockRestore();
    vi.advanceTimersByTime(11_000);
    expect(await fresh.highlightCode("let a = 1", "swift")).toContainEqual({ text: "let", tone: "keyword" });
  } finally {
    vi.useRealTimers();
  }
});
