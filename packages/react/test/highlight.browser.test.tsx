import { useState, type ReactNode } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import "../src/code/styles.css";
import "../src/chat/styles.css";
import { ChatMessage, type Message } from "../src/chat/index.js";
import { CodeBlock, CodeTabs, DiffViewer, LogViewer } from "../src/code/index.js";
import { grammars } from "../src/code/languages.js";
import { highlightCode } from "../src/ssr.js";
import { samples } from "./code-samples.js";
import { hold } from "./hold.js";
import { render, serve } from "./render.js";

const source = `/** The depth of a station. */
export async function read<T extends Row>(id: string): Promise<T | null> {
  const row = await load(\`/stations/\${id}\`);
\treturn row ?? null; // ${"far below the pier ".repeat(8)}
}
`;
/** The first use of the library also waits for the development server. */
const patient = { timeout: 5000 };
const code = () => document.querySelector(".aq-snippet code")!;
const all = (selector: string) => Array.from(document.querySelectorAll<HTMLElement>(selector));
const words = (tone: string) => all(`[data-syntax="${tone}"]`).map((node) => node.textContent);
const colored = () => expect.poll(() => words("keyword").length, patient).toBeGreaterThan(0);
afterEach(() => vi.restoreAllMocks());

test("a changed source or language never shows the tokens of the earlier one", async () => {
  const typescript = hold("typescript");
  const python = hold("python");
  const { rerender } = await render(<CodeBlock source="const depth = 1;" language="ts" />);
  await rerender(<CodeBlock source="def depth(): pass" language="python" />);
  python.release();
  await expect.poll(() => words("keyword"), patient).toEqual(["def", "pass"]);
  typescript.release();
  expect(typescript.loader).toHaveBeenCalled();
  await new Promise((done) => setTimeout(done, 60));
  expect(words("keyword")).toEqual(["def", "pass"]);
  const seen = new Set<string>();
  // Every state of the page counts, not only the last one.
  const watch = new MutationObserver(() => seen.add(code().textContent + "|" + words("keyword").join()));
  watch.observe(code(), { subtree: true, childList: true, characterData: true });
  await rerender(<CodeBlock source={"let depth;\nconst next = 1;"} language="ts" />);
  await expect.poll(() => words("keyword"), patient).toEqual(["let", "const"]);
  await rerender(<CodeBlock source={"let depth;\nreturn next;"} language="ts" />);
  await expect.poll(() => words("keyword"), patient).toEqual(["let", "return"]);
  await rerender(<CodeBlock source={"let depth;\nreturn next;"} language="CSV" />);
  expect(words("keyword")).toEqual([]);
  watch.disconnect();
  const first = "let depth;\nconst next = 1;|";
  const second = "let depth;\nreturn next;|";
  const allowed = [first, `${first}let,const`, second, `${second}let`, `${second}let,return`];
  expect([...seen].filter((state) => !allowed.includes(state))).toEqual([]);
});

test("lines wait in plain text when there is no time to color them at once", async () => {
  const { rerender } = await render(<CodeBlock source={"let a;\nlet b;"} language="ts" />);
  await colored();
  let time = performance.now();
  // Every look at the clock finds the time used up.
  const clock = vi.spyOn(performance, "now").mockImplementation(() => (time += 1000));
  await rerender(<CodeBlock source={"let a;\nconst c = 1;\nreturn c;"} language="ts" />);
  expect(code().textContent).toBe("let a;\nconst c = 1;\nreturn c;");
  // The first line is the same, so it keeps its color.
  expect(words("keyword")).toEqual(["let"]);
  clock.mockRestore();
  await expect.poll(() => words("keyword"), patient).toEqual(["let", "const", "return"]);
});

test("a reply that grows faster than it can be colored still gets its colors", async () => {
  const lines = Array.from({ length: 60 }, (_, i) => `const a${i} = ${i};`);
  const text = (count: number) => lines.slice(0, count).join("\n");
  // The language is there, so only the work itself takes time.
  await highlightCode("let a;", "ts");
  let time = 0;
  // Every line takes most of a step, and new words come after a few steps.
  const clock = vi.spyOn(performance, "now").mockImplementation(() => (time += 3));
  const { rerender } = await render(<CodeBlock source={text(40)} language="ts" />);
  for (let count = 41; count <= 60; count++) {
    await rerender(<CodeBlock source={text(count)} language="ts" />);
    await new Promise((done) => setTimeout(done, 10));
  }
  const early = words("keyword").length;
  clock.mockRestore();
  expect(early).toBeGreaterThan(20);
  await expect.poll(() => words("keyword").length, patient).toBe(60);
});

test("a line that grows gets its colors in the frame that shows it", async () => {
  const { rerender } = await render(<CodeBlock source={"let a;\n"} language="ts" />);
  await colored();
  const first = document.querySelector(".aq-line")!.firstElementChild!.firstElementChild;
  for (const text of [
    "let a;\ncon",
    "let a;\nconst b",
    "let a;\nconst b = 1;\nretur",
    "let a;\nconst b = 1;\nreturn",
  ]) {
    await rerender(<CodeBlock source={text} language="ts" />);
    // No waiting: the render that shows the words colors them.
    const last = text.split("\n").at(-1)!.split(" ")[0]!;
    expect(code().textContent).toBe(text);
    expect(words("keyword").includes(last)).toBe(["const", "return"].includes(last));
  }
  // The line above was not drawn again.
  expect(document.querySelector(".aq-line")!.firstElementChild!.firstElementChild).toBe(first);
});

test("supplied tokens win, and one block can stay plain", async () => {
  const loader = vi.spyOn(grammars, "typescript");
  const text = "const depth = 16;";
  await render(
    <>
      <CodeBlock language="ts" source={text} tokens={[{ text: "const depth", tone: "comment" }, { text: " = 16;" }]} />
      <CodeBlock language="ts" source={text} tokens={[{ text: "other", tone: "comment" }]} />
      <CodeBlock language="ts" source={text} highlight={false} />
      <CodeBlock language="CSV" source={text} />
      <CodeBlock source={text} filename="depth.ts" />
      <LogViewer language="ts" lines={[text]} />
      <DiffViewer language="ts" source={"+" + text} />
    </>,
  );
  await new Promise((done) => setTimeout(done, 60));
  expect(words("comment")).toEqual(["const depth"]);
  expect(words("keyword")).toEqual([]);
  expect(words("addition")).toEqual(["+" + text]);
  for (const block of all(".aq-snippet code")) expect(block.textContent).toContain(text);
  expect(loader).not.toHaveBeenCalled();
});

test("each file of a set of tabs and a code part of a reply get their colors", async () => {
  const sql = vi.spyOn(grammars, "sql");
  const files = [
    { filename: "depth.py", language: "py", source: "def depth(): pass" },
    { filename: "depth.sql", language: "SQL", source: "SELECT depth FROM tide" },
  ];
  const message: Message = {
    id: "reply",
    author: "assistant",
    parts: [{ type: "code", source: "let depth", language: "Swift" }],
  };
  await render(
    <>
      <CodeTabs label="Files" files={files} />
      <ChatMessage message={message} />
    </>,
  );
  await expect.poll(() => words("keyword").toSorted(), patient).toEqual(["def", "let", "pass"]);
  // A tab that nobody has opened loads nothing.
  expect(sql).not.toHaveBeenCalled();
  await userEvent.click(page.getByRole("tab", { name: "depth.sql" }));
  await expect.poll(() => words("keyword").toSorted(), patient).toEqual(["FROM", "SELECT", "def", "let", "pass"]);
});

test("a block can leave the page while its language loads", async () => {
  const log = vi.spyOn(console, "error");
  const { release } = hold("java");
  const { unmount } = await render(<CodeBlock source="public class Tide {}" language="Java" />);
  await unmount();
  release();
  await new Promise((done) => setTimeout(done, 60));
  expect(log).not.toHaveBeenCalled();
});

test("the browser takes over markup that a server has colored, and loads no grammar", async () => {
  const tokens = await highlightCode(source, "ts");
  const loader = vi.spyOn(grammars, "typescript");
  const { hydrate } = await serve(<CodeBlock source={source} language="ts" tokens={tokens} />);
  expect(words("keyword")).toContain("export");
  const errors = await hydrate();
  expect(errors()).toEqual([]);
  expect(loader).not.toHaveBeenCalled();
  expect(code().textContent).toBe(source);
});

test("the browser takes over plain markup before it adds the colors", async () => {
  const { hydrate } = await serve(<CodeBlock source={source} language="ts" />);
  expect(words("plain").join("\n")).toBe(source.slice(0, -1));
  const errors = await hydrate();
  await colored();
  expect(errors()).toEqual([]);
});

test("selected and copied code is the source, without numbers", async () => {
  await render(<CodeBlock source={source} language="ts" lineNumbers />);
  await colored();
  const write = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
  await userEvent.click(page.getByRole("button", { name: "Copy code ts" }));
  expect(write).toHaveBeenCalledWith(source);
  const lines = all(".aq-line > span:last-child").map((line) => line.textContent);
  expect(lines.join("")).toBe(source);
  getSelection()!.selectAllChildren(code());
  const selected = getSelection()!.toString();
  expect(selected.replaceAll(/\n+/g, "\n").trim()).toBe(source.trim());
  getSelection()!.removeAllRanges();
});

test("markup in the source stays text", async () => {
  const text = '<img src=x onerror="document.title=1"><script>document.title = "2"</script>';
  const title = document.title;
  const { container } = await render(<CodeBlock source={text} language="html" />);
  await expect.poll(() => words("tag").length, patient).toBeGreaterThan(0);
  expect(container.querySelector("img, script")).toBeNull();
  expect(code().textContent).toBe(text);
  expect(document.title).toBe(title);
});

test("direction characters keep their warning, and code reads from the left on every page", async () => {
  const frame = (children: ReactNode) => <div dir="rtl">{children}</div>;
  await render(frame(<CodeBlock source={"let a = 1; // \u202e2"} language="ts" />), { direction: "rtl" });
  await colored();
  await expect.element(page.getByText(/direction controls/)).toBeVisible();
  const [first, second] = all("[data-syntax]").map((token) => token.getBoundingClientRect().left);
  expect(first).toBeLessThan(second!);
});

test("typing and Stop answer while a large block grows", async () => {
  // Work in one piece would take several hundred milliseconds here.
  const chunk = samples.TSX!.source + "\n\n";
  const big = chunk.repeat(60);
  const stop = vi.fn<() => void>();
  function Reply() {
    const [size, grow] = useState(1000);
    return (
      <>
        <input aria-label="Message" />
        <button onClick={stop}>Stop</button>
        <button onClick={() => grow((now) => now + 400)}>Grow</button>
        <CodeBlock source={big.slice(0, size)} language="tsx" />
      </>
    );
  }
  await render(<Reply />);
  const grow = page.getByRole("button", { name: "Grow" }).element() as HTMLButtonElement;
  const timer = setInterval(() => grow.click(), 16);
  try {
    await userEvent.type(page.getByRole("textbox", { name: "Message" }), "Compare");
    await expect.element(page.getByRole("textbox", { name: "Message" })).toHaveValue("Compare");
    await userEvent.click(page.getByRole("button", { name: "Stop" }));
    expect(stop).toHaveBeenCalledTimes(1);
  } finally {
    clearInterval(timer);
  }
  await expect.poll(() => words("keyword").length, patient).toBeGreaterThan(8);
});
