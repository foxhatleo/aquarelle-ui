import "../src/styles/styles.css";
import "../src/chat/styles.css";
import "../../prose/src/styles.css";
import { expect, test } from "vitest";

import { ChatMessage, Transcript, type ChatPart, type Message } from "../src/chat/index.js";
import { render } from "./render.js";

const reply = (...parts: ChatPart[]): Message => ({ id: "answer", author: "assistant", parts });
const english = "The two shallowest stations account for most of the change in the estuary this summer. ";
const hebrew = "שתי התחנות הרדודות ביותר אחראיות לרוב השינוי בשפך הנהר בקיץ הזה. ";
/** The visible end of the last line of an element. */
function lastLine(node: Element) {
  const range = document.createRange();
  range.selectNodeContents(node);
  return [...range.getClientRects()].at(-1)!;
}

test("reply text has the leading and width of reading text, and code keeps the column", async () => {
  await render(
    <div style={{ inlineSize: 704 }}>
      <Transcript
        messages={[
          reply(
            { type: "text", text: english.repeat(4).trim() + "\n \n\n" + english + "\nSame paragraph\n\n" },
            { type: "code", source: "const deep = 12;" },
          ),
        ]}
      />
    </div>,
  );
  const paragraphs = [...document.querySelectorAll(".aq-turn p")];
  expect(paragraphs).toHaveLength(2);
  const style = getComputedStyle(paragraphs[0]!);
  expect(parseFloat(style.lineHeight)).toBeCloseTo(25.6, 1);
  const [first, second] = paragraphs.map((node) => node.getBoundingClientRect());
  expect(first!.width).toBe(608);
  // One blank line or several, the space between paragraphs is the documented one.
  expect(second!.top - first!.bottom).toBeCloseTo(16, 1);
  expect(second!.height).toBeCloseTo(3 * 25.6, 0);
  expect(document.querySelector(".aq-snippet")!.getBoundingClientRect().width).toBe(704);
});

test("each paragraph takes the direction of its own text", async () => {
  const message = reply({ type: "text", text: hebrew.repeat(3) + "\n\n" + english.repeat(3) });
  const { rerender } = await render(<ChatMessage message={message} />);
  const check = () => {
    const [own, other] = [...document.querySelectorAll(".aq-turn p")];
    expect(getComputedStyle(own!).direction).toBe("rtl");
    expect(getComputedStyle(other!).direction).toBe("ltr");
    expect(lastLine(own!).right).toBeCloseTo(own!.getBoundingClientRect().right, 0);
    expect(lastLine(other!).left).toBeCloseTo(other!.getBoundingClientRect().left, 0);
  };
  check();
  await rerender(<ChatMessage message={message} />, { direction: "rtl" });
  check();
});

test("details of a tool are paragraphs with their own direction too", async () => {
  await render(<ChatMessage message={reply({ type: "tool", name: "Lookup", status: "failed", detail: hebrew })} />);
  const [paragraph] = document.querySelectorAll(".aq-turn p");
  expect(getComputedStyle(paragraph!).direction).toBe("rtl");
});

test("blank text takes no space", async () => {
  const code: ChatPart = { type: "code", source: "a" };
  const { rerender } = await render(<ChatMessage message={reply(code)} />);
  const height = () => document.querySelector(".aq-turn")!.getBoundingClientRect().height;
  const before = height();
  await rerender(<ChatMessage message={reply({ type: "text", text: "\n " }, code)} />);
  expect(height()).toBe(before);
});

test("an article inside a reply looks as it does on a page", async () => {
  const article = (
    <article className="aq-prose">
      <header>
        <h2>Tides</h2>
      </header>
      <p>
        Read the <a href="#log">log</a> <small>daily</small>
      </p>
      <p>Then compare.</p>
      <details>
        <summary>Stations</summary>
        <p>South pier</p>
      </details>
      <footer>Field notes</footer>
    </article>
  );
  await render(
    <>
      <div id="page" style={{ lineHeight: "var(--aq-leading-body)", overflowWrap: "anywhere" }}>
        {article}
      </div>
      <ChatMessage message={reply({ type: "text", text: "x" })} renderPart={() => article} />
    </>,
  );
  const read = (root: string) =>
    [...document.querySelectorAll(`${root} .aq-prose, ${root} .aq-prose *`)].map((node) => {
      const { color, fontSize, fontWeight, lineHeight, display, marginTop, whiteSpace, textDecorationLine } =
        getComputedStyle(node);
      const mark = getComputedStyle(node, "::after").content;
      return [
        node.tagName,
        color,
        fontSize,
        fontWeight,
        lineHeight,
        display,
        marginTop,
        whiteSpace,
        textDecorationLine,
        mark,
      ].join(" ");
    });
  expect(read(".aq-turn")).toEqual(read("#page"));
});
