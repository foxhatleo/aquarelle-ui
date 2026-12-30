import { expect, onTestFinished, test } from "vitest";
import { commands } from "vitest/browser";

import "../src/editorial/styles.css";
import "../../prose/src/styles.css";
import { ReadingProgress } from "../src/editorial/index.js";
import { Anchor } from "../src/index.js";
import { render } from "./render.js";

async function print() {
  onTestFinished(() => commands.media("screen"));
  await commands.media("print");
}

test("a closed disclosure prints its content", async () => {
  const { container } = await render(
    <article className="aq-prose">
      <details>
        <summary>How we record a sample</summary>
        <p>Scan the station marker.</p>
      </details>
    </article>,
  );
  const text = container.querySelector("details p")!;
  const visible = () => text.checkVisibility() && text.getBoundingClientRect().height > 10;
  expect(visible()).toBe(false);
  await print();
  expect(visible()).toBe(true);
  expect(container.querySelector("details")!.getBoundingClientRect().bottom).toBeGreaterThan(
    text.getBoundingClientRect().bottom,
  );
  await commands.media("screen");
  expect(visible()).toBe(false);
});

test("a link to another site prints its address", async () => {
  const { container } = await render(
    <article className="aq-prose">
      <a href="https://example.org/report">survey report</a>
      <a href="#samples">second station</a>
      <Anchor href="https://example.org/log">log</Anchor>
    </article>,
  );
  const after = () =>
    [...container.querySelectorAll("a")].map((node) =>
      getComputedStyle(node, "::after").content.replace(/^normal$/, "none"),
    );
  expect(after()).toEqual(["none", "none", "none"]);
  await print();
  const [site, fragment, component] = after();
  // Firefox reports the source of the text and the others report the text.
  expect(site).toMatch(/https:\/\/example\.org\/report|attr\(href\)/);
  expect([fragment, component]).toEqual(["none", "none"]);
});

test("a printed page keeps a heading with its text, a question with its answer and a figure whole", async () => {
  const { container } = await render(
    <article className="aq-prose">
      <h2>Station records</h2>
      <p>Two readings.</p>
      <figure>
        <figcaption>West approach</figcaption>
      </figure>
      <details>
        <summary>When is the path open?</summary>
        <p>For two hours around low water.</p>
      </details>
      <table>
        <caption>Readings</caption>
        <tbody>
          <tr>
            <td>42 cm</td>
          </tr>
        </tbody>
      </table>
    </article>,
  );
  await print();
  const style = (selector: string) => getComputedStyle(container.querySelector(selector)!);
  expect([style("h2").breakAfter, style("caption").breakAfter]).toEqual(["avoid", "avoid"]);
  // Chromium does not keep a summary with its answer by "break-after", so the whole disclosure stays together.
  const whole = ["figure", "tr", "details"].map((selector) => style(selector).breakInside);
  expect(whole).toEqual(["avoid", "avoid", "avoid"]);
  // A long table still continues on the next page.
  expect(style("table").breakInside).toBe("auto");
  // Firefox has no control over single lines at the edge of a page.
  if (CSS.supports("orphans", "3")) expect([style("p").orphans, style("p").widows]).toEqual(["3", "3"]);
});

test("reading progress does not print", async () => {
  const { container } = await render(<ReadingProgress articleId="none" />);
  const bar = container.querySelector("progress")!;
  expect(bar.checkVisibility()).toBe(true);
  await print();
  expect(bar.checkVisibility()).toBe(false);
});
