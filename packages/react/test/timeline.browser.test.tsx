import { expect, test } from "vitest";

import { Timeline } from "../src/index.js";
import { render } from "./render.js";

const box = (element: Element) => element.getBoundingClientRect();
const all = (part: string) => Array.from(document.querySelectorAll(".mantine-Timeline-" + part));
const middle = ({ left, width }: DOMRect) => left + width / 2;
/** The middle of the first line of an element's text, which starts at its top. */
const firstLine = (element: Element) => box(element).top + parseFloat(getComputedStyle(element).lineHeight) / 2;
const icon = <svg width="12" height="12" />;

for (const fontSize of [14, 16])
  test(`items of ${fontSize}px text follow each other closely`, async () => {
    await render(
      <div style={{ fontSize, lineHeight: 1.5 }}>
        <Timeline active={0}>
          <Timeline.Item title="Collected">19 June</Timeline.Item>
          <Timeline.Item title="Reviewed" />
          <Timeline.Item>21 June</Timeline.Item>
          <Timeline.Item title="Published">24 June</Timeline.Item>
        </Timeline>
      </div>,
    );
    const items = all("item").map(box);
    for (const [i, item] of items.slice(1).entries()) expect(item.top - items[i]!.bottom).toBeCloseTo(20, 1);
    for (const bullet of all("itemBullet").map(box)) expect([bullet.width, bullet.height]).toEqual([16, 16]);
    const [title] = all("itemTitle");
    const [text] = all("itemContent");
    expect(box(title!).height).toBeCloseTo(fontSize * 1.5, 1);
    expect(box(text!).top - box(title!).bottom).toBeCloseTo(4, 1);
    // An item with a title only ends with it, so the gap after it is no larger than the others.
    expect(items[1]!.bottom).toBeCloseTo(box(all("itemTitle")[1]!).bottom, 1);
  });

const layouts = [
  { name: "plain" },
  { name: "large bullets", bulletSize: 32 },
  { name: "bullets at the end", align: "right" },
  { name: "text on both sides", opposite: "08:00" },
  { name: "right to left", direction: "rtl" },
] as const;
test.for(layouts)("bullets sit on their line and beside the first line of text: $name", async (layout) => {
  const { direction = "ltr", opposite, name, ...props } = { direction: undefined, opposite: undefined, ...layout };
  await render(
    <Timeline active={1} {...props}>
      <Timeline.Item title="Collected" bullet={icon} opposite={opposite}>
        19 June
      </Timeline.Item>
      <Timeline.Item title={name} opposite={opposite}>
        21 June
      </Timeline.Item>
    </Timeline>,
    { direction },
  );
  const [first, second] = all("itemBullet").map(box);
  const size = "bulletSize" in layout ? layout.bulletSize : 16;
  expect(first!.width).toBe(size);
  for (const [i, title] of all("itemTitle").entries()) {
    const { top, height } = [first, second][i]!;
    expect(firstLine(title)).toBeCloseTo(top + height / 2, 0);
  }
  const item = all("item")[0]!;
  const line = getComputedStyle(item, "::before");
  const width = parseFloat(line.borderInlineStartWidth);
  const x =
    direction === "rtl"
      ? box(item).right - parseFloat(line.right) - width / 2
      : box(item).left + parseFloat(line.left) + width / 2;
  expect(x).toBeCloseTo(middle(first!), 1);
  expect(middle(second!)).toBeCloseTo(middle(first!), 1);
  // From the top of one bullet to the top of the next.
  expect(box(item).top).toBeCloseTo(first!.top, 1);
  expect(box(item).bottom - parseFloat(line.bottom)).toBeCloseTo(second!.top, 1);
  // The icon keeps its size.
  expect(box(document.querySelector("svg")!).width).toBe(12);
});
