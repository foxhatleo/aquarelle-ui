import "../src/styles/styles.css";
import "../src/forms/styles.css";
import { beforeEach, expect, test } from "vitest";
import { page } from "vitest/browser";

import { UploadQueue, type UploadItem } from "../src/forms/index.js";
import { Button, TextInput } from "../src/index.js";
import { applyMedia } from "./media.js";
import { render } from "./render.js";

const noop = () => {};
const items = (["cancelled", "failed", "complete"] as const).map((status, i): UploadItem => ({
  id: String(i),
  file: new File(["1"], `tide-log-${status}.csv`),
  status,
  progress: 0,
}));
const queue = (list: readonly UploadItem[] = items) => (
  <div style={{ padding: 16 }}>
    <UploadQueue
      label="Field notes"
      error="Retry or remove unfinished files."
      items={list}
      onAdd={noop}
      onCancel={noop}
      onRetry={noop}
      onRemove={noop}
      onReset={noop}
    />
    <TextInput label="Name" error="Enter a name." />
    <Button variant="default">Save</Button>
  </div>
);
const box = (element: Element) => element.getBoundingClientRect();
const button = (name: string) => page.getByRole("button", { name, exact: true }).element();
/** The glyphs, not the box that holds them. */
function text(content: string) {
  const range = document.createRange();
  range.selectNodeContents(page.getByText(content, { exact: true }).first().element());
  return range.getBoundingClientRect();
}

beforeEach(async () => {
  await page.viewport(375, 800);
});

for (const direction of ["ltr", "rtl"] as const) {
  const [start, end] = direction === "rtl" ? (["right", "left"] as const) : (["left", "right"] as const);
  test(`the actions of a file stand together at the end of its row in ${direction}`, async () => {
    await render(queue(), { direction });
    for (const { file } of items.slice(0, 2)) {
      const [retry, remove] = [button("Retry " + file.name), button("Remove " + file.name)];
      const row = box(retry.closest("li")!);
      const line = retry.closest("li")!.clientTop;
      expect(box(retry).top).toBe(box(remove).top);
      expect(Math.abs(box(retry)[end] - box(remove)[start])).toBeCloseTo(8, 0);
      expect(Math.abs(row[end] - box(remove)[end])).toBeCloseTo(12, 0);
      expect(box(retry).top - row.top - line).toBeCloseTo(row.bottom - box(retry).bottom, 0);
    }
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(375);
  });

  test(`a file name starts at the same edge as its status in ${direction}`, async () => {
    await render(queue(), { direction });
    const cancelled = text("tide-log-cancelled.csv");
    expect(Math.abs(cancelled[start] - text("Cancelled")[start])).toBeLessThanOrEqual(1);
    // A result starts with its mark.
    const mark = page.getByText("Complete").element().previousElementSibling!;
    expect(Math.abs(cancelled[start] - box(mark)[start])).toBeLessThanOrEqual(1);
  });

  test(`Clear all stands beside Add files and ends where the icons of the files do in ${direction}`, async () => {
    await render(queue(), { direction });
    const add = box(document.querySelector(".aq-upload-picker")!);
    const clear = box(button("Clear all"));
    const middle = ({ top, bottom }: DOMRect) => (top + bottom) / 2;
    expect(middle(clear)).toBeCloseTo(middle(add), 0);
    const icon = button("Remove tide-log-failed.csv").querySelector("svg")!;
    // A letter keeps a little space at its side.
    expect(Math.abs(text("Clear all")[end] - box(icon)[end])).toBeLessThan(1.5);
    const area = box(document.querySelector(".aq-upload-area")!);
    // The edge of 1px and the same 12px as in the rows.
    expect(Math.abs(add[start] - area[start])).toBeCloseTo(13, 0);
    expect(add.top - area.top).toBeCloseTo(13, 0);
  });
}

test("a row keeps its height from waiting to complete", async () => {
  const states = [
    { status: "queued", progress: 0 },
    { status: "uploading", progress: 0 },
    { status: "uploading", progress: 40 },
    { status: "complete", progress: 100 },
    { status: "failed", progress: 0 },
  ] as const;
  await render(queue(states.map((state, i) => ({ ...items[0]!, ...state, id: "state-" + i }))));
  const heights = page
    .getByRole("listitem")
    .elements()
    .map((row) => box(row.querySelector(".aq-upload-details")!).height);
  expect(heights).toEqual(states.map(() => heights[0]));
});

test("the hint about dropping gives way in a small window and on touch, so Clear all stays beside Add files", async () => {
  await page.viewport(800, 800);
  await render(queue());
  const words = page.getByText("or drop them here").element();
  /** How far Clear all ends from the edge of the area, if it is on the line of Add files. */
  const beside = () => {
    const [area, add] = [".aq-upload-area", ".aq-upload-picker"].map((name) => box(document.querySelector(name)!));
    const clear = box(button("Clear all"));
    return clear.top < add!.bottom && clear.bottom > add!.top && Math.round(area!.right - clear.right);
  };
  expect(words.checkVisibility()).toBe(true);
  expect(beside()).toBe(13);
  await page.viewport(320, 800);
  expect(words.checkVisibility()).toBe(false);
  expect(beside()).toBe(13);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
  await page.viewport(800, 800);
  applyMedia(/pointer: coarse/, ".aq-upload-area");
  expect(words.checkVisibility()).toBe(false);
  expect(beside()).toBe(13);
});

test("a long file name wraps inside its row", async () => {
  await page.viewport(320, 800);
  const file = new File(["1"], "sample.2027.03.16.海港調查.السجلات-extended-filename-north-jetty.csv");
  await render(
    <UploadQueue
      label="Field notes"
      items={[{ ...items[0]!, file }]}
      onAdd={noop}
      onCancel={noop}
      onRetry={noop}
      onRemove={noop}
      onReset={noop}
    />,
  );
  const name = page.getByText(file.name, { exact: true }).element();
  expect(box(name).right).toBeLessThanOrEqual(box(name.closest("li")!).right);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
});

test("the queue's error keeps the distance of a text field and its picker the weight of a button", async () => {
  await render(queue());
  const gap = (message: string) => {
    const error = page.getByText(message).element();
    return box(error).top - box(error.previousElementSibling!).bottom;
  };
  expect(gap("Retry or remove unfinished files.")).toBeCloseTo(8, 0);
  expect(gap("Retry or remove unfinished files.")).toBeCloseTo(gap("Enter a name."), 0);
  const picker = page.getByText("Add files").element().parentElement!;
  expect(getComputedStyle(picker).fontWeight).toBe(getComputedStyle(button("Save")).fontWeight);
});

test("long words move Clear all below instead of leaving a letter per line for the hint", async () => {
  await page.viewport(800, 800);
  const labels = { add: "Dateien hinzufügen", drop: "oder hier ablegen", reset: "Alle entfernen" };
  // A narrow panel of a wide window, where the hint stays.
  await render(<div style={{ inlineSize: 320 }}>{queue()}</div>, { labels: { uploadQueue: labels } });
  const lines = (element: Element) => box(element).height / parseFloat(getComputedStyle(element).lineHeight);
  const words = page.getByText(labels.drop).element();
  expect(lines(words)).toBeLessThan(2.1);
  expect(lines(page.getByText(labels.add).element())).toBeCloseTo(1, 1);
  const [area, clear] = [box(document.querySelector(".aq-upload-area")!), box(button(labels.reset))];
  expect(clear.top).toBeGreaterThanOrEqual(box(words).bottom);
  // The same edge as beside a short label.
  expect(area.right - clear.right).toBeCloseTo(13, 0);
});
