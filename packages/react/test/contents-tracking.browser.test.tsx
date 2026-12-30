import "../src/editorial/styles.css";
import { useState, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import { beforeEach, expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { TableOfContents } from "../src/editorial/index.js";
import { render } from "./render.js";

const items = [
  { id: "gauge", label: "Gauge log" },
  { id: "review", label: "Review" },
  { id: "question", label: "Questions" },
];
const section = (id: string, height: number, title: CSSProperties = {}) => (
  <section key={id} style={{ height }}>
    <h2 id={id} tabIndex={-1} style={{ margin: 0, ...title }}>
      {id}
    </h2>
  </section>
);
// The last section is too short for its heading to reach the top.
const sections = [section("gauge", 1000), section("review", 1000), section("question", 200)];
const pane: CSSProperties = { height: 600, overflowY: "auto" };
const find = (id: string) => document.getElementById(id)!;
const link = (name: string) => page.getByRole("link", { name });
const marked = () => Array.from(document.querySelectorAll("nav [aria-current=location]"), (mark) => mark.textContent);
const marks = (...labels: string[]) => vi.waitFor(() => expect(marked()).toEqual(labels));
/** Wait until a jump or a new window size is over and tracking listens again. */
const settled = () => new Promise((done) => setTimeout(done, 250));
/** Let the next measurement happen, where a test expects that it changes nothing. */
const measured = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));

function fresh() {
  window.scrollTo(0, 0);
  history.replaceState(null, "", location.pathname + location.search);
}
beforeEach(async () => {
  await page.viewport(500, 600);
  fresh();
  onTestFinished(fresh);
});
const show = (children: ReactNode, props: Partial<ComponentProps<typeof TableOfContents>> = {}) =>
  render(
    <>
      <div style={{ position: "fixed", insetBlockEnd: 0 }}>
        <TableOfContents {...({ items, ...props } as ComponentProps<typeof TableOfContents>)} />
      </div>
      {children}
    </>,
  );

test("the contents follow the reader through the page", async () => {
  const onActiveChange = vi.fn();
  await show(sections, { onActiveChange });
  await marks("Gauge log");
  // A section becomes current in the top quarter, not only at the very top.
  window.scrollTo(0, 800);
  await measured();
  await marks("Gauge log");
  window.scrollTo(0, 900);
  await marks("Review");
  window.scrollTo(0, 1200);
  await measured();
  window.scrollTo(0, 5000);
  await marks("Questions");
  window.scrollTo(0, 0);
  await marks("Gauge log");
  const reported = onActiveChange.mock.calls.map(([id]) => id);
  expect(reported).toEqual(["gauge", "review", "question", "gauge"]);
});

test("the contents follow the reader through a pane", async () => {
  await show(
    <div id="pane" style={pane}>
      {sections}
    </div>,
  );
  await marks("Gauge log");
  find("pane").scrollTop = 900;
  await marks("Review");
  find("pane").scrollTop = 5000;
  await marks("Questions");
});

/** A screen of fixed size, so that nothing inside the pane changes the size of the page. */
const inScreen = (children: ReactNode) => (
  <div style={{ height: 1400, overflow: "hidden" }}>
    <div id="pane" style={pane}>
      {children}
    </div>
  </div>
);

test("the contents follow a pane that changes height", async () => {
  await show(inScreen(sections));
  find("pane").scrollTop = 700;
  await settled();
  expect(marked()).toEqual(["Gauge log"]);
  // The next heading is now in the top quarter.
  find("pane").style.height = "1400px";
  await marks("Review");
});

test("sections that arrive later in a pane are followed before the reader scrolls", async () => {
  const contents = <TableOfContents items={items} />;
  const screen = (children: ReactNode) => (
    <>
      {contents}
      {inScreen(children)}
    </>
  );
  const { rerender } = await render(screen(null));
  await settled();
  expect(marked()).toEqual([]);
  await rerender(screen(sections));
  await marks("Gauge log");
  // An application can replace the article while the contents stay.
  await rerender(screen(null));
  await measured();
  await rerender(screen(sections.slice(1, 2)));
  await marks("Review");
});

test("nothing is current before the first section", async () => {
  await show([<div key="intro" style={{ height: 1000 }} />, ...sections]);
  await measured();
  expect(marked()).toEqual([]);
  window.scrollTo(0, 500);
  await marks("Gauge log");
  window.scrollTo(0, 0);
  await marks();
});

test("a chosen section that cannot reach the top stays current until the reader scrolls", async () => {
  const short = [section("gauge", 1000), section("review", 100), section("question", 400)];
  await show(short);
  await marks("Gauge log");
  await userEvent.click(link("Review"));
  await marks("Review");
  await settled();
  expect(window.scrollY).toBe(900);
  await page.viewport(500, 620);
  await settled();
  expect(marked()).toEqual(["Review"]);
  window.scrollTo(0, 0);
  await marks("Gauge log");
  // The address already names this section, so the browser reports no change.
  await userEvent.click(link("Review"));
  await marks("Review");
});

for (const type of ["wheel", "touchmove", "pointerdown"])
  test(`a ${type} during a jump gives the contents back to the reader`, async () => {
    await show(sections);
    await userEvent.click(link("Review"));
    await marks("Review");
    window.dispatchEvent(new Event(type));
    window.scrollTo(0, 0);
    await marks("Gauge log");
  });

test("a key that scrolls during a jump gives the contents back to the reader", async () => {
  await show(sections);
  await userEvent.click(link("Review"));
  await userEvent.keyboard("{Home}");
  await vi.waitFor(() => expect(window.scrollY).toBe(0));
  await marks("Gauge log");
});

test("a key that does not scroll leaves a jump alone", async () => {
  await show([section("gauge", 1000), section("review", 100), section("question", 400)]);
  await userEvent.click(link("Review"));
  await settled();
  window.scrollTo(0, 0);
  await marks("Gauge log");
  // The jump is still under way, as with smooth scrolling. The page ends before this section reaches the top.
  link("Review")
    .element()
    .dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  window.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" }));
  window.scrollTo(0, 900);
  await settled();
  expect(marked()).toEqual(["Review"]);
});

test("an address outside the contents keeps a mark where the reader arrives", async () => {
  await show([
    ...sections,
    <p key="note" id="note">
      Footnote
    </p>,
  ]);
  window.scrollTo(0, 900);
  await marks("Review");
  location.hash = "#gone";
  await settled();
  expect(marked()).toEqual(["Review"]);
  location.hash = "#note";
  await marks("Questions");
});

test("a page that does not scroll starts at its first section and keeps the chosen one", async () => {
  await show(items.map(({ id }) => section(id, 40)));
  await marks("Gauge log");
  await userEvent.click(link("Questions"));
  await marks("Questions");
  await settled();
  await page.viewport(500, 700);
  await measured();
  expect(marked()).toEqual(["Questions"]);
});

test("an address or a default decides the first section", async () => {
  const onActiveChange = vi.fn();
  const { unmount } = await show(sections, { defaultActive: "review", onActiveChange });
  await settled();
  expect(marked()).toEqual(["Review"]);
  expect(onActiveChange).not.toHaveBeenCalled();
  window.scrollTo(0, 100);
  await marks("Gauge log");
  await unmount();
  history.replaceState(null, "", "#question");
  await show(sections, { defaultActive: "review" });
  await marks("Questions");
});

test("the owner of a controlled section decides, and hears each change once", async () => {
  const onActiveChange = vi.fn();
  await show(sections, { active: "question", onActiveChange });
  await settled();
  expect(onActiveChange).not.toHaveBeenCalled();
  window.scrollTo(0, 100);
  await vi.waitFor(() => expect(onActiveChange).toHaveBeenCalledWith("gauge"));
  window.scrollTo(0, 200);
  await measured();
  expect(onActiveChange).toHaveBeenCalledTimes(1);
  expect(marked()).toEqual(["Questions"]);
});

test("an application can write the current section to the address while the reader scrolls", async () => {
  function Report() {
    const [active, set] = useState<string | null>(null);
    return (
      <TableOfContents
        items={items}
        active={active}
        onActiveChange={(id) => {
          set(id);
          if (id) history.replaceState(null, "", "#" + id);
        }}
      />
    );
  }
  await render(
    <>
      <Report />
      {sections}
    </>,
  );
  await marks("Gauge log");
  // Without a pause, as while dragging a scrollbar.
  for (const top of [950, 1000, 5000, 100]) {
    window.scrollTo(0, top);
    await measured();
  }
  expect(marked()).toEqual(["Gauge log"]);
});

test("another pane that scrolls does not end the choice of a section", async () => {
  await show([
    <div key="log" id="log" style={{ height: 100, overflowY: "auto" }}>
      <div style={{ height: 900 }} />
    </div>,
    section("gauge", 900),
    section("review", 100),
    section("question", 400),
  ]);
  await userEvent.click(link("Review"));
  await settled();
  find("log").scrollTop = 300;
  await measured();
  expect(marked()).toEqual(["Review"]);
});

test("sections that are hidden or appear later are followed as they are", async () => {
  const { rerender } = await render(<TableOfContents items={items} />);
  await measured();
  expect(marked()).toEqual([]);
  await rerender(
    <>
      <TableOfContents items={items} />
      {section("gauge", 1000)}
      {section("review", 1000, { display: "none" })}
      {section("question", 1000)}
    </>,
  );
  await marks("Gauge log");
  window.scrollTo(0, 1100);
  await measured();
  await marks("Gauge log");
});
