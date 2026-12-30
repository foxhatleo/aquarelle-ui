import { expect, test } from "vitest";
import { commands } from "vitest/browser";

import "../src/code/styles.css";
import { CodeBlock, type CodeToken } from "../src/code/index.js";
import { failures, schemes, token } from "./contrast.js";
import { render } from "./render.js";

const tokens: readonly CodeToken[] = [
  { text: "const", tone: "keyword" },
  { text: " depth = ", tone: "plain" },
  { text: "16", tone: "number" },
  { text: " + ", tone: "plain" },
  { text: '"m"', tone: "string" },
  { text: "\n" },
  { text: "read", tone: "function" },
  { text: "<Tide", tone: "type" },
  { text: "// metres\n", tone: "comment" },
];
const source = tokens.map(({ text }) => text).join("");
const kinds = ["keyword", "string", "number", "function", "type", "comment"] as const;
const color = (kind: string) => getComputedStyle(document.querySelector(`.aq-line [data-syntax="${kind}"]`)!).color;
const colors = () => kinds.map(color);

for (const appearance of schemes)
  test(`${appearance} code has one set of colors in every accent`, async () => {
    const { rerender } = await render(<CodeBlock source={source} tokens={tokens} />, { appearance, accent: "jade" });
    const roles = kinds.map((kind) => token(`--aq-code-${kind}`));
    expect(colors()).toEqual(roles);
    expect(new Set([...roles, color("plain")]).size).toBe(7);
    // A change means success or danger. Ordinary code must not look like one.
    for (const status of ["success", "danger"]) expect(roles).not.toContain(token(`--aq-${status}`));
    for (const element of document.querySelectorAll("[data-syntax]")) element.setAttribute("data-case", "token");
    expect(failures(".aq-line [data-syntax]")).toEqual([]);
    expect(await commands.audit()).toEqual([]);
    await rerender(<CodeBlock source={source} tokens={tokens} />, { appearance, accent: "rose" });
    expect(colors()).toEqual(roles);
  });

for (const appearance of schemes)
  for (const accent of ["aqua", "iris", "jade", "olive", "rose"] as const)
    test(`a marked line keeps readable colors in ${appearance} ${accent}`, async () => {
      const { container } = await render(<CodeBlock source={source} tokens={tokens} highlightLines={[1, 2]} />, {
        appearance,
        accent,
      });
      for (const line of container.querySelectorAll(".aq-line"))
        expect(getComputedStyle(line).backgroundColor).toBe(token("--aq-accent-subtle"));
      expect(colors()).toEqual(kinds.map((kind) => token(`--aq-code-${kind}`)));
      expect(color("plain")).toBe(token("--aq-text"));
      for (const element of container.querySelectorAll("[data-syntax]")) element.setAttribute("data-case", "token");
      expect(failures(".aq-line [data-syntax]")).toEqual([]);
    });

test("a tag shares the color of a type, and a property that of a function", async () => {
  const pieces: CodeToken[] = [
    { text: "li", tone: "tag" },
    { text: "key", tone: "property" },
  ];
  await render(<CodeBlock source="likey" tokens={pieces} />, {
    colors: { light: { "code-type": "#3a3a3a", "code-function": "#2b2b2b" } },
    appearance: "light",
  });
  expect([color("tag"), color("property")]).toEqual(["rgb(58, 58, 58)", "rgb(43, 43, 43)"]);
});

test("markup of an application with the same attribute keeps its own look", async () => {
  await render(
    <p>
      {[...kinds, "addition"].map((kind) => (
        <span key={kind} data-syntax={kind}>
          word
        </span>
      ))}
    </p>,
  );
  const text = getComputedStyle(document.querySelector("p")!);
  for (const word of document.querySelectorAll("[data-syntax]")) {
    expect(getComputedStyle(word).color).toBe(text.color);
    expect(getComputedStyle(word).fontWeight).toBe(text.fontWeight);
  }
});
