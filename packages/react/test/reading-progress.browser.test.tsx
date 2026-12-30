import "../src/editorial/styles.css";
import type { CSSProperties, ReactNode } from "react";
import { expect, onTestFinished, test, vi } from "vitest";
import { page } from "vitest/browser";

import { ReadingProgress } from "../src/editorial/index.js";
import { render } from "./render.js";

const pane: CSSProperties = { height: 400, overflowY: "auto" };
const tall = <div style={{ height: 1400 }}>Report</div>;
const bar = () => page.getByRole("progressbar", { name: "Reading progress" });
const reads = (value: number) => expect.element(bar()).toHaveAttribute("value", String(value));
const find = (id: string) => document.getElementById(id)!;
const inPane = (children: ReactNode) => (
  <>
    <ReadingProgress articleId="report" />
    <div id="pane" style={pane}>
      {children}
    </div>
  </>
);

test("progress follows an article through the pane that scrolls it", async () => {
  await render(
    inPane(
      <>
        <div style={{ height: 200 }}>Filters</div>
        <article id="report">{tall}</article>
      </>,
    ),
  );
  await reads(0);
  // The article starts 200px down and has 1000px more than the pane shows.
  find("pane").scrollTop = 700;
  await reads(50);
  find("pane").scrollTop = 1200;
  await reads(100);
  find("pane").scrollTop = 0;
  await reads(0);
});

test("progress follows an article that scrolls by itself, also when it grows", async () => {
  const article = (children: ReactNode) => (
    <>
      <ReadingProgress articleId="report" />
      <article id="report" style={pane}>
        {children}
      </article>
    </>
  );
  const { rerender } = await render(article(tall));
  await reads(0);
  find("report").scrollTop = 500;
  await reads(50);
  await rerender(
    article(
      <>
        {tall}
        <div style={{ height: 1000 }}>Appendix</div>
      </>,
    ),
  );
  await reads(25);
});

test("progress follows a pane that changes height or gains content above the article", async () => {
  const article = <article id="report">{tall}</article>;
  // The page keeps its size, so only the pane itself can report the change.
  const screen = (children: ReactNode) => <div style={{ height: 1000, overflow: "hidden" }}>{inPane(children)}</div>;
  const { rerender } = await render(screen(article));
  find("pane").scrollTop = 500;
  await reads(50);
  find("pane").style.height = "900px";
  await reads(100);
  find("pane").style.height = "400px";
  await reads(50);
  // Without this, browsers move the scroll position to match.
  find("pane").style.overflowAnchor = "none";
  await rerender(
    screen(
      <>
        <div key="notice" style={{ height: 300 }}>
          Notice
        </div>
        <article id="report" key="report">
          {tall}
        </article>
      </>,
    ),
  );
  await reads(20);
});

test("a pane that starts to scroll later takes over from the page", async () => {
  await render(inPane(<article id="report">{tall}</article>));
  find("pane").style.height = "1400px";
  find("pane").scrollTop = 0;
  await reads(0);
  find("pane").style.height = "400px";
  find("pane").scrollTop = 500;
  await reads(50);
});

test("a container that only scrolls sideways does not replace the page", async () => {
  await render(
    <>
      <ReadingProgress articleId="report" />
      <div style={{ overflowX: "auto" }}>
        <article id="report" style={{ height: 5000, width: 3000 }}>
          Report
        </article>
      </div>
    </>,
  );
  onTestFinished(() => window.scrollTo(0, 0));
  await reads(0);
  window.scrollTo(0, document.documentElement.scrollHeight);
  await reads(100);
});

test("a page whose body carries the scrolling styles still scrolls as a page", async () => {
  document.body.setAttribute("style", "height: 100vh; overflow-y: auto");
  onTestFinished(() => {
    window.scrollTo(0, 0);
    document.body.removeAttribute("style");
  });
  await render(
    <>
      <ReadingProgress articleId="report" />
      <article id="report" style={{ height: 5000 }}>
        Report
      </article>
    </>,
  );
  await reads(0);
  window.scrollTo(0, document.documentElement.scrollHeight);
  await reads(100);
});

test("scrolling another pane does not report the article again", async () => {
  const onChange = vi.fn();
  await render(
    <>
      <ReadingProgress articleId="report" value={0} onChange={onChange} />
      <article id="report" style={pane}>
        {tall}
      </article>
      <div id="pane" style={pane}>
        {tall}
      </div>
    </>,
  );
  const calls = onChange.mock.calls.length;
  find("pane").scrollTop = 500;
  find("report").scrollTop = 500;
  await vi.waitFor(() => expect(onChange).toHaveBeenLastCalledWith(50));
  expect(onChange.mock.calls.length).toBe(calls + 1);
});
