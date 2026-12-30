import type { ReactNode } from "react";
import { expect, test } from "vitest";
import { page } from "vitest/browser";

import { ActionIcon, Button, Group, Stack, Text } from "../src/index.js";
import { one } from "./contrast.js";
import { applyMedia } from "./media.js";
import { render } from "./render.js";

const mark = (
  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14">
    <path d="M0 7h14" stroke="currentColor" />
  </svg>
);
const sizes = ["xs", "sm", "xl", "compact-xs", "compact-sm", "compact-md"] as const;

for (const direction of ["ltr", "rtl"] as const) {
  test(`a flush button starts at the text edge at every size in ${direction}`, async () => {
    await render(
      <main dir={direction} style={{ inlineSize: 400 }}>
        {sizes.map((size) => (
          <Group key={size}>
            <Button className="aq-flush" variant="subtle" size={size}>
              Read field notes
            </Button>
            <Button className="aq-flush" variant="subtle" size={size} leftSection={mark} data-mark="">
              Station details
            </Button>
          </Group>
        ))}
        {sizes.map((size) => (
          <div key={size}>
            <Button className="aq-flush" variant="subtle" size={size} leftSection={mark} data-first="">
              Station details
            </Button>
          </div>
        ))}
      </main>,
    );
    const start = ({ left, right }: DOMRect) => (direction === "rtl" ? -right : left);
    const edge = start(document.querySelector("main")!.getBoundingClientRect());
    const labels = document.querySelectorAll(".aq-flush:not([data-mark], [data-first]) .aq-button-label");
    const marks = document.querySelectorAll("[data-first] svg");
    expect([labels.length, marks.length]).toEqual([sizes.length, sizes.length]);
    const check = () => {
      for (const item of [...labels, ...marks]) {
        const range = document.createRange();
        range.selectNode(item.firstChild ?? item);
        const box = item instanceof SVGElement ? item.getBoundingClientRect() : range.getBoundingClientRect();
        expect(Math.abs(start(box) - edge), item.closest("button")!.dataset["size"]).toBeLessThanOrEqual(1);
      }
    };
    check();
    applyMedia(/pointer: coarse/, "");
    check();
  });
}

const rect = (element: Element) => element.getBoundingClientRect();
const all = ["xs", "sm", "md", "lg", "xl", "compact-xs", "compact-sm", "compact-md", "compact-lg", "compact-xl"];

const words = (element: Element) => {
  const range = document.createRange();
  range.selectNodeContents(element);
  return range.getBoundingClientRect();
};

for (const direction of ["ltr", "rtl"] as const)
  test(`a flush button takes the room of its words between two lines in ${direction}`, async () => {
    const column = (name: string, item: ReactNode) => (
      <Stack gap="sm" w={150} p={16} key={name} data-testid={name}>
        <Text>Above</Text>
        {item}
        <Text>Below</Text>
      </Stack>
    );
    const notes = { one: "Notes", two: "Compare the notes of every station" };
    await render(
      <main dir={direction}>
        {all.map((size) => {
          const flush = { className: "aq-flush", variant: "subtle", size } as const;
          return [
            column(`${size} one text`, <Text size={size.replace("compact-", "")}>{notes.one}</Text>),
            column(`${size} one button`, <Button {...flush}>{notes.one}</Button>),
            column(
              `${size} one icon`,
              <Button {...flush} leftSection={mark}>
                {notes.one}
              </Button>,
            ),
            column(`${size} two button`, <Button {...flush}>{notes.two}</Button>),
          ];
        })}
      </main>,
    );
    /** The space above and below the words. */
    const space = (name: string) => {
      const [above, item, below] = Array.from(one(name).children);
      const text = words(item!.querySelector(".aq-button-label") ?? item!);
      return [text.top - words(above!).bottom, words(below!).top - text.bottom];
    };
    for (const size of all) {
      const plain = space(`${size} one text`);
      for (const name of [`${size} one button`, `${size} one icon`, `${size} two button`])
        for (const [i, distance] of space(name).entries())
          expect.soft(Math.abs(distance - plain[i]!), `${name} ${i ? "below" : "above"}`).toBeLessThanOrEqual(1.1);
      const button = one(`${size} two button`).querySelector("button")!;
      expect(rect(button.querySelector(".aq-button-label")!).height, size).toBeGreaterThan(
        rect(one(`${size} one button`).querySelector(".aq-button-label")!).height,
      );
      // A Stack does not stretch the box, and the box stays inside the column.
      expect(rect(one(`${size} one button`).querySelector("button")!).width, size).toBeLessThan(110);
      expect(one(`${size} two button`).scrollWidth, size).toBeLessThanOrEqual(150);
    }
  });

for (const direction of ["ltr", "rtl"] as const)
  test(`a flush button keeps a small box and the gaps of its row in ${direction}`, async () => {
    await render(
      <main dir={direction} style={{ padding: 16 }}>
        {all.map((size) => (
          <Group key={size} gap={16} data-row={size}>
            <Button className="aq-flush" variant="subtle" size={size}>
              Notes
            </Button>
            <a href="#details">Details</a>
          </Group>
        ))}
      </main>,
    );
    const rows = Array.from(document.querySelectorAll<HTMLElement>("[data-row]"));
    const heights = () => rows.map((row) => rect(row.querySelector("button")!).height);
    const check = () => {
      for (const row of rows) {
        const [button, link] = [row.querySelector("button")!, row.querySelector("a")!];
        const name = row.dataset["row"]!;
        const { paddingInlineStart, paddingInlineEnd } = getComputedStyle(button);
        expect.soft([paddingInlineStart, paddingInlineEnd], name).toEqual(["5px", "5px"]);
        // One pixel of border and five of padding, so ten of a card with sixteen stay free.
        const [box, edge, label] = [rect(button), rect(row), rect(button.querySelector(".aq-button-label")!)];
        expect.soft(direction === "ltr" ? edge.left - box.left : box.right - edge.right, name).toBeCloseTo(6, 0);
        const gap = direction === "ltr" ? rect(link).left - label.right : label.left - rect(link).right;
        expect.soft(gap, name).toBeCloseTo(16, 0);
        expect.soft((box.top + box.bottom) / 2, name).toBeCloseTo((rect(link).top + rect(link).bottom) / 2, 0);
      }
    };
    const boxes = heights();
    expect(boxes.map(Math.round)).toEqual([24, 28, 32, 36, 40, 24, 28, 32, 36, 40]);
    check();
    applyMedia(/pointer: coarse/, "");
    check();
    // The type of the smallest sizes grows for a finger, and their box with it.
    expect(heights().map(Math.round)).toEqual([28, 28, 32, 36, 40, 28, 28, 28, 28, 28]);
  });

for (const direction of ["ltr", "rtl"] as const)
  test(`two flush buttons in a Stack each answer a finger in 44 pixels in ${direction}`, async () => {
    await render(
      <Stack gap="md" p={16}>
        <Button className="aq-flush" variant="subtle">
          Read field notes
        </Button>
        <Button className="aq-flush" variant="subtle">
          Station details
        </Button>
      </Stack>,
      { direction },
    );
    applyMedia(/pointer: coarse/, "");
    for (const button of document.querySelectorAll("button")) {
      const { left, top, width, height } = rect(button);
      for (const dy of [-21, 21])
        expect
          .soft(button.contains(document.elementFromPoint(left + width / 2, top + height / 2 + dy)), `${dy}`)
          .toBe(true);
    }
  });

test("a short flush button keeps its words at the edge and answers taps beside them", async () => {
  await render(
    <main style={{ padding: 16 }}>
      <Button className="aq-flush" variant="subtle">
        Go
      </Button>
    </main>,
  );
  applyMedia(/pointer: coarse/, "");
  const button = document.querySelector("button")!;
  const { left, top, width, height } = rect(button);
  expect(rect(button.querySelector(".aq-button-label")!).left).toBeCloseTo(16, 0);
  expect(width).toBeLessThan(44);
  for (const dx of [-21, 21])
    expect(button.contains(document.elementFromPoint(left + width / 2 + dx, top + height / 2)), `${dx}`).toBe(true);
});

test("the focus ring of a flush button stays inside a narrow page", async () => {
  await page.viewport(320, 600);
  await render(
    <div style={{ marginInline: 8 }}>
      <Button className="aq-flush" variant="subtle">
        Read field notes
      </Button>
    </div>,
  );
  document.querySelector("button")!.focus();
  const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(document.activeElement!);
  expect([outlineStyle, outlineWidth, outlineOffset]).toEqual(["solid", "2px", "-2px"]);
});

test("an icon button in a line of text adds no height and still answers a finger in 44 pixels", async () => {
  await render(
    <Stack gap="sm" p={16}>
      <Text>Above</Text>
      <Group gap="xs">
        <Text>Station ID NW-034</Text>
        <ActionIcon className="aq-flush" variant="subtle" size="xs" aria-label="Copy station ID">
          {mark}
        </ActionIcon>
      </Group>
      <Text>Below</Text>
    </Stack>,
  );
  const [above, row, below] = Array.from(document.querySelector("button")!.closest(".mantine-Stack-root")!.children);
  const button = document.querySelector("button")!;
  const check = () => {
    expect([rect(button).width, rect(button).height]).toEqual([24, 24]);
    expect(rect(row!.firstElementChild!).top - rect(above!).bottom).toBeCloseTo(12, 0);
    expect(rect(below!).top - rect(row!.firstElementChild!).bottom).toBeCloseTo(12, 0);
  };
  check();
  applyMedia(/pointer: coarse/, "");
  check();
  const { left, top } = rect(button);
  for (const [dx, dy] of [
    [0, 21],
    [0, -21],
    [21, 0],
    [-21, 0],
  ] as const)
    expect(button.contains(document.elementFromPoint(left + 12 + dx, top + 12 + dy)), `${dx} ${dy}`).toBe(true);
});
