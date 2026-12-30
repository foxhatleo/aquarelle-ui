import { expect, test } from "vitest";
import { commands } from "vitest/browser";

import "../src/code/styles.css";
import { CodeBlock } from "../src/code/index.js";
import { samples } from "./code-samples.js";
import { failures, schemes } from "./contrast.js";
import { render } from "./render.js";

const all = (selector: string) => Array.from(document.querySelectorAll<HTMLElement>(selector));

for (const appearance of schemes)
  test(`every language keeps its source and has readable colors in ${appearance}`, { timeout: 20000 }, async () => {
    await render(
      Object.entries(samples).map(([language, sample]) => (
        <CodeBlock key={language} language={language} source={sample.source} highlightLines={[2]} lineNumbers />
      )),
      { appearance },
    );
    const blocks = all(".aq-snippet code");
    await expect
      .poll(() => blocks.filter((block) => !block.querySelector('[data-syntax]:not([data-syntax="plain"])')).length, {
        timeout: 15000,
      })
      .toBe(0);
    for (const [i, { source: original }] of Object.values(samples).entries()) {
      const lines = Array.from(blocks[i]!.querySelectorAll(".aq-line > span:last-child"));
      expect(lines.map((line) => line.textContent).join("")).toBe(original);
    }
    for (const token of all("[data-syntax]")) token.setAttribute("data-case", token.dataset.syntax!);
    expect(failures("[data-syntax]")).toEqual([]);
    expect(await commands.audit()).toEqual([]);
  });
