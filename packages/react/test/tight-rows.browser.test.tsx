import type { ReactNode } from "react";
import { expect, test } from "vitest";
import { page } from "vitest/browser";

import {
  Badge,
  Button,
  ButtonGroup,
  type ButtonGroupProps,
  Card,
  Group,
  Indicator,
  ScrollRegion,
  Stack,
  StatusIndicator,
  Table,
  Title,
} from "../src/index.js";
import { render } from "./render.js";

const all = (selector: string) => Array.from(document.querySelectorAll<HTMLElement>(selector));
const box = (element: Element) => element.getBoundingClientRect();
/** The lines of text an element draws. A word split over two lines counts twice. */
function lines(element: Element) {
  const range = document.createRange();
  range.selectNodeContents(element);
  return new Set(Array.from(range.getClientRects(), ({ top }) => Math.round(top))).size;
}
function expectNoSidewaysScroll() {
  const root = document.scrollingElement!;
  expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth);
}
const widths = [320, 375];

test.each(widths)("button words stay whole beside a title at %ipx", async (width) => {
  await page.viewport(width, 800);
  await render(
    <Group wrap="nowrap">
      <Title order={3}>Log</Title>
      <span>Readings from the northern stations, sorted by date.</span>
      <Group wrap="nowrap">
        <Button>Cancel</Button>
        <Button>Publish</Button>
      </Group>
    </Group>,
  );
  expect(all(".aq-button-label").map(lines)).toEqual([1, 1]);
  expectNoSidewaysScroll();
});

test.each(widths)("buttons, badges and statuses stay whole in table cells at %ipx", async (width) => {
  await page.viewport(width, 800);
  await render(
    <ScrollRegion label="Stations">
      <Table>
        <Table.Tbody>
          {["Archived", "Past due"].map((status) => (
            <Table.Tr key={status}>
              <Table.Td>Northern harbour bridge</Table.Td>
              <Table.Td>Temperature and salinity</Table.Td>
              <Table.Td>
                <Badge>{status}</Badge>
              </Table.Td>
              <Table.Td>
                <StatusIndicator tone="danger">Unreachable</StatusIndicator>
              </Table.Td>
              <Table.Td>
                <Button size="xs">Review</Button>
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </ScrollRegion>,
  );
  expect.soft(all("td .aq-button-label").map(lines)).toEqual([1, 1]);
  expect.soft(all("td .aq-status > span").map(lines)).toEqual([1, 1]);
  const badges = all("td .mantine-Badge-label");
  expect.soft(badges.map((label) => label.scrollWidth - label.clientWidth)).toEqual([0, 0]);
  expectNoSidewaysScroll();
});

test.each([
  [
    "three badges",
    ["Waiting for review", "Northern station", "Confirmed"].map((text) => <Badge key={text}>{text}</Badge>),
  ],
  ["a long badge beside a word", ["Readings", <Badge key="badge">Waiting for the regional office to confirm</Badge>]],
])("%s in a row shorten before they widen a narrow page", async (_, row) => {
  await page.viewport(320, 800);
  await render(<Group wrap="nowrap">{row}</Group>);
  expectNoSidewaysScroll();
});

test("a badge in a table cell keeps an explicit width and stays inside a fixed column", async () => {
  await page.viewport(320, 800);
  const text = "Waiting for the regional office";
  const table = (cells: ReactNode[], layout?: "fixed") => (
    <ScrollRegion label="Stations">
      <Table layout={layout}>
        <Table.Tbody>
          <Table.Tr>
            {cells.map((cell, index) => (
              <Table.Td key={index}>{cell}</Table.Td>
            ))}
          </Table.Tr>
        </Table.Tbody>
      </Table>
    </ScrollRegion>
  );
  const { rerender } = await render(
    table([
      <Badge key="max" maw={100}>
        {text}
      </Badge>,
      <Badge key="width" w={100}>
        {text}
      </Badge>,
      <Group key="row" wrap="nowrap">
        <span>Northern harbour bridge</span>
        <Badge>{text}</Badge>
      </Group>,
    ]),
  );
  expect(all(".mantine-Badge-root").map((badge) => Math.round(box(badge).width))).toEqual([
    100,
    100,
    expect.any(Number),
  ]);
  const label = all(".mantine-Badge-label").at(-1)!;
  expect(label.scrollWidth).toBe(label.clientWidth);
  await rerender(table(["Northern harbour bridge", <Badge key="badge">{text}</Badge>], "fixed"));
  expect(box(all(".mantine-Badge-root")[0]!).right).toBeLessThanOrEqual(box(all("td").at(-1)!).right);
});

test("a very long word still breaks inside its button, badge or status", async () => {
  await page.viewport(320, 800);
  const word = "Rechtsschutzversicherungsgesellschaften";
  await render(
    <Stack w={288}>
      <div>
        <Button>{word} verwalten</Button>
      </div>
      <Group wrap="nowrap">
        <Badge>{word}</Badge>
      </Group>
      <StatusIndicator tone="info">{word + word}</StatusIndicator>
    </Stack>,
  );
  for (const element of all(".aq-button, .mantine-Badge-root, .aq-status"))
    expect(box(element).width).toBeLessThanOrEqual(288);
  expectNoSidewaysScroll();
});

const actions = (names: string[], props?: ButtonGroupProps, fullWidth = false) => (
  <ButtonGroup {...props}>
    {names.map((name) => (
      <Button key={name} variant="default" fullWidth={fullWidth}>
        {name}
      </Button>
    ))}
  </ButtonGroup>
);
test("a button group stacks when its labels do not fit", async () => {
  await page.viewport(280, 800);
  await render(actions(["Preview changes", "Save draft", "Publish"]));
  const buttons = all(".aq-button").map(box);
  expect(all(".aq-button-label").map(lines)).toEqual([1, 1, 1]);
  expect(new Set(buttons.map(({ top }) => top)).size).toBeGreaterThan(1);
  // Each row ends at the same edge, so the stack still reads as one unit.
  const right = Math.max(...buttons.map((button) => button.right));
  expect(buttons.at(-1)!.right).toBeCloseTo(right, 0);
  expect(buttons.at(-1)!.left).toBeCloseTo(buttons[0]!.left, 0);
  expectNoSidewaysScroll();
});

test("a button group that fits stays on one row at its own width", async () => {
  await page.viewport(320, 800);
  await render(actions(["Back", "Continue"]));
  const [back, next] = all(".aq-button").map(box);
  expect(next!.top).toBe(back!.top);
  expect(next!.left).toBeCloseTo(back!.right, 0);
  expect(next!.right).toBeLessThan(250);
});

test.each([
  [320, ["One", "Two"]],
  [1000, ["Preview changes", "Save draft", "Publish"]],
])("full-width buttons share one row equally at %ipx", async (width, names) => {
  await page.viewport(width, 800);
  await render(actions(names, {}, true));
  const buttons = all(".aq-button").map(box);
  expect(new Set(buttons.map(({ top }) => top)).size).toBe(1);
  for (const button of buttons) expect(button.width).toBeCloseTo(width / names.length, 0);
});

test("full-width buttons take their own rows when the labels do not fit", async () => {
  await page.viewport(320, 800);
  await render(actions(["Preview changes", "Save draft", "Publish"], {}, true));
  expect(all(".aq-button-label").map(lines)).toEqual([1, 1, 1]);
  expect(Math.max(...all(".aq-button").map((button) => box(button).right))).toBeCloseTo(320, 0);
  expectNoSidewaysScroll();
});

test("a button group keeps one row beside a paragraph on a wide screen and wraps on a narrow one", async () => {
  const rows = () => new Set(all(".aq-button").map((button) => box(button).top)).size;
  await page.viewport(1000, 800);
  await render(
    <Group wrap="nowrap">
      <p>{"Readings from the northern stations, sorted by date and depth. ".repeat(6)}</p>
      {actions(["Preview changes", "Save draft", "Publish"])}
    </Group>,
  );
  expect(rows()).toBe(1);
  expect(all(".aq-button-label").map(lines)).toEqual([1, 1, 1]);
  expectNoSidewaysScroll();
  await page.viewport(320, 800);
  expect(rows()).toBeGreaterThan(1);
  expectNoSidewaysScroll();
});

test("a button group with its own width leaves room for the text beside it", async () => {
  await page.viewport(1000, 800);
  await render(
    <Group wrap="nowrap">
      <span>Range</span>
      {actions(["Day", "Week"], { w: "100%" })}
    </Group>,
  );
  expect(box(all(".aq-button")[0]!.parentElement!).right).toBeCloseTo(1000, 0);
  expectNoSidewaysScroll();
});

test("a status or an inline indicator is as wide as its content in a stretching parent", async () => {
  await page.viewport(1000, 800);
  const content = (
    <>
      <StatusIndicator tone="success">Synced</StatusIndicator>
      <Indicator label="4">
        <Button>Inbox</Button>
      </Indicator>
      <Indicator inline={false} label="2">
        <div>Full row</div>
      </Indicator>
    </>
  );
  for (const parent of [<Card key="card">{content}</Card>, <Stack key="stack">{content}</Stack>]) {
    const { unmount } = await render(parent);
    expect(box(all(".aq-status")[0]!).width).toBeLessThan(150);
    const [inline, block] = all(".mantine-Indicator-root").map((element) => box(element).width);
    expect(inline).toBeCloseTo(box(all(".aq-button")[0]!).width, 0);
    expect(block).toBeGreaterThan(800);
    await unmount();
  }
});
