import { expect, test } from "vitest";

// Read the source styles. Bundlers rewrite language selectors, which hides ones an engine would drop.
import "../../prose/src/styles.css";
import { schemes, token } from "./contrast.js";
import { render } from "./render.js";

const read = (node: Element | null) => {
  const style = getComputedStyle(node!);
  return {
    leading: Math.round((parseFloat(style.lineHeight) / parseFloat(style.fontSize)) * 100) / 100,
    slant: style.fontStyle,
    dots: style.getPropertyValue("text-emphasis-style").includes("dot"),
    synthesis: style.getPropertyValue("font-synthesis-style"),
  };
};
const cjk = { leading: 1.9, slant: "normal", dots: false, synthesis: "none" };
const latin = { leading: 1.72, slant: "normal", dots: false, synthesis: "auto" };

test.for([
  ["zh-Hans", "潮位记录", "请在涨潮前", "完成"],
  ["ja", "潮位の記録", "満潮の前に", "完了"],
  ["ko", "조위 기록", "만조 전에", "완료"],
])("%s articles use their own leading and emphasis dots", async ([lang, title, text, emphasis]) => {
  const { container } = await render(
    <article className="aq-prose" lang={lang}>
      <h2>{title}</h2>
      <p>
        {text}
        <em>{emphasis}</em>
      </p>
      <p lang="en">
        Read the <em>gauge</em> first.
      </p>
    </article>,
  );
  const node = (selector: string) => read(container.querySelector(selector));
  expect(node("article")).toEqual(cjk);
  expect(node("h2")).toEqual({ ...cjk, leading: 1.5 });
  expect(node("p")).toEqual(cjk);
  expect(node("p em")).toEqual({ ...cjk, dots: true });
  expect(node("p[lang=en]")).toEqual(latin);
  expect(node("p[lang=en] em")).toEqual({ ...latin, slant: "italic" });
});

test("a Japanese passage inside an English article keeps the article's own style around it", async () => {
  const { container } = await render(
    <article className="aq-prose" lang="en">
      <p>
        Read the <em>gauge</em> first.
      </p>
      <p lang="ja">
        満潮の前に<em>完了</em>
      </p>
    </article>,
  );
  const node = (selector: string) => read(container.querySelector(selector));
  expect(node("article")).toEqual(latin);
  expect(node("p em")).toEqual({ ...latin, slant: "italic" });
  expect(node("p[lang=ja]")).toEqual(cjk);
  expect(node("p[lang=ja] em")).toEqual({ ...cjk, dots: true });
});

for (const appearance of schemes)
  test(`${appearance} highlighted words look different from selected words and from links`, async () => {
    const { container } = await render(
      <article className="aq-prose">
        <p>
          Read the <mark>low tide</mark> table.
        </p>
      </article>,
      { appearance },
    );
    const mark = container.querySelector("mark")!;
    const plain = getComputedStyle(mark);
    const selected = getComputedStyle(mark, "::selection");
    expect([plain.backgroundColor, plain.color]).toEqual([token("--aq-warning-bg"), token("--aq-text")]);
    expect([selected.backgroundColor, selected.color]).toEqual([
      token("--aq-selection-bg"),
      token("--aq-selection-text"),
    ]);
    expect(token("--aq-selection-bg")).not.toBe(token("--aq-accent-subtle"));
  });
