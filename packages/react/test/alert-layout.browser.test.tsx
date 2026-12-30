import { beforeEach, expect, onTestFinished, test } from "vitest";
import { page } from "vitest/browser";

import { DataTable } from "../src/data/index.js";
import { NotificationQueue } from "../src/feedback/index.js";
import { Alert, StatusIndicator } from "../src/index.js";

import "../src/data/styles.css";
import "../src/feedback/styles.css";
import { all, one } from "./contrast.js";
import { applyMedia } from "./media.js";
import { render } from "./render.js";

const tones = ["success", "warning", "danger", "info", "neutral"] as const;
const long = "Two rows need attention before you can save the whole survey of the northern coast";
const box = (element: Element) => element.getBoundingClientRect();
const middle = ({ top, height }: DOMRect) => top + height / 2;
/** The box of the first line of the words. */
function line(element: Element) {
  const range = document.createRange();
  range.selectNodeContents(element);
  return range.getClientRects()[0]!;
}
/** The distances in reading direction, and how far the icon is above or below the first line. */
function measure(alert: Element) {
  const icon = box(alert.querySelector(".aq-alert-icon > *")!);
  const words = line(alert.querySelector("span[id], .aq-alert-message")!);
  const { left, right } = box(alert);
  const rtl = getComputedStyle(alert).direction === "rtl";
  return {
    before: rtl ? right - icon.right : icon.left - left,
    gap: rtl ? icon.left - words.right : words.left - icon.right,
    offset: Math.abs(middle(icon) - middle(words)),
    lines: Math.round(box(alert.querySelector("span[id], .aq-alert-message")!).height / words.height),
  };
}
const square = (size?: number) => (
  <svg viewBox="0 0 16 16" {...(size && { width: size, height: size })}>
    <rect width="16" height="16" />
  </svg>
);

beforeEach(() => page.viewport(500, 900));

for (const direction of ["ltr", "rtl"] as const)
  test(`the icon of an alert is close to the words and level with their first line in ${direction}`, async () => {
    await render(
      <>
        <Alert color="warning" title="Late" data-testid="title">
          Add a date.
        </Alert>
        <Alert color="warning" title={long} data-testid="wrapped" withCloseButton />
        <Alert color="warning" data-testid="message">
          {long + ". " + long}
        </Alert>
        <Alert title="Late" icon={square(16)} data-testid="small" />
        <Alert title="Late" icon={square(24)} data-testid="large" />
        <Alert title="Late" icon={square()} data-testid="unsized" />
      </>,
      { direction },
    );
    for (const id of ["title", "wrapped", "message", "small", "large", "unsized"]) {
      const { before, gap, offset } = measure(one(id));
      // The drawing starts 1.5px inside its box, at the padding of 12px. The alert has an edge of 1px.
      expect.soft(before, id).toBeCloseTo(11.5, 0);
      expect.soft(gap, id).toBeCloseTo(8, 0);
      expect.soft(offset, id).toBeLessThanOrEqual(1);
    }
    expect(measure(one("wrapped")).lines).toBeGreaterThan(1);
    const widths = ["title", "small", "large", "unsized"].map((id) => box(one(id).querySelector("svg")!).width);
    expect(widths).toEqual([20, 16, 20, 20]);
  });

test("an alert without an icon starts its words at the padding", async () => {
  await render(<Alert title="Late" icon={null} data-testid="none" />);
  expect(line(one("none").querySelector("span[id]")!).left - box(one("none")).left).toBeCloseTo(13, 0);
});

for (const direction of ["ltr", "rtl"] as const)
  test(`the cross of an alert is about as far from the edge as the words in ${direction}`, async () => {
    await render(<Alert title="Late" icon={null} withCloseButton data-testid="alert" />, { direction });
    const [alert, words, cross] = [one("alert"), one("alert").querySelector("span[id]")!, "button path"];
    const [outer, text, mark] = [box(alert), line(words), box(alert.querySelector(cross)!)];
    const [start, end] =
      direction === "ltr"
        ? [text.left - outer.left, outer.right - mark.right]
        : [outer.right - text.right, mark.left - outer.left];
    expect(Math.abs(start - end)).toBeLessThanOrEqual(1.5);
    const button = box(alert.querySelector("button")!);
    expect(button.left).toBeGreaterThan(outer.left + 4);
    expect(button.right).toBeLessThan(outer.right - 4);
  });

test("the icon takes the color of the title in every variant", async () => {
  const variants = ["light", "filled", "outline", "default", "white"] as const;
  await render(
    variants.flatMap((variant) =>
      tones.map((tone) => <Alert key={variant + tone} variant={variant} color={tone} title="Late" />),
    ),
  );
  const alerts = all(".aq-alert");
  expect(alerts).toHaveLength(25);
  for (const alert of alerts) {
    const [icon, title] = [alert.querySelector("svg")!, alert.querySelector("span[id]")!];
    expect(getComputedStyle(icon).fill).toBe(getComputedStyle(title).color);
  }
});

for (const direction of ["ltr", "rtl"] as const)
  test(`the icon of a status or a notice stays level with the first line when the words wrap in ${direction}`, async () => {
    const run = () => {};
    await render(
      <div style={{ inlineSize: 240 }}>
        <StatusIndicator tone="warning">{long}</StatusIndicator>
        <StatusIndicator tone="success">Saved</StatusIndicator>
        <NotificationQueue
          items={[
            { id: "long", tone: "danger", message: long, action: { label: "Try again", run } },
            { id: "short", tone: "info", message: "Saved" },
          ]}
        />
      </div>,
      { direction },
    );
    const words = (status: Element) => line(status.querySelector("[data-aq-message]") ?? status.querySelector("span")!);
    const statuses = all(".aq-status");
    expect(statuses).toHaveLength(4);
    for (const status of statuses)
      expect(Math.abs(middle(box(status.querySelector("svg")!)) - middle(words(status)))).toBeLessThanOrEqual(1);
    expect(box(statuses[0]!).height).toBeGreaterThan(2 * box(statuses[1]!).height - 10);
    // So is the cross of a notice, whose size adds nothing to the row.
    for (const row of all(".aq-notices > li"))
      expect(
        Math.abs(middle(box(row.querySelector("[data-aq-dismiss] svg")!)) - middle(words(row))),
      ).toBeLessThanOrEqual(1);
    expect(box(all(".aq-notices > li")[1]!).height).toBeCloseTo(12 + 21 + 12 + 2, 0);
    // An action below the message starts where its words do.
    const [label, message] = [line(document.querySelector(".aq-notices .aq-button-label")!), words(statuses[2]!)];
    expect(label.top).toBeGreaterThan(message.bottom);
    const start = direction === "ltr" ? label.left - message.left : message.right - label.right;
    expect(Math.abs(start)).toBeLessThanOrEqual(1.5);
  });

for (const direction of ["ltr", "rtl"] as const)
  test(`the cross of an alert or a notice as wide as the page answers a finger inside it in ${direction}`, async () => {
    applyMedia(/pointer: coarse/, "");
    await page.viewport(320, 600);
    const { margin } = document.body.style;
    onTestFinished(() => {
      document.body.style.margin = margin;
    });
    document.body.style.margin = "0";
    await render(
      <>
        <Alert title="Late" withCloseButton style={{ borderRadius: 0 }} />
        <NotificationQueue items={[{ id: "short", tone: "info", message: "Saved" }]} />
      </>,
      { direction },
    );
    // Room that sticks out would let the page scroll sideways.
    expect(document.documentElement.scrollWidth).toBe(320);
    for (const [cross, edge] of [
      [".aq-alert-close", ".aq-alert"],
      ["[data-aq-dismiss]", ".aq-notices > li"],
    ] as const) {
      const button = document.querySelector(cross)!;
      const { insetInlineEnd, width, height } = getComputedStyle(button, "::before");
      expect([width, height]).toEqual(["44px", "44px"]);
      const [frame, small] = [box(document.querySelector(edge)!), box(button)];
      const room = direction === "ltr" ? frame.right - small.right : small.left - frame.left;
      // The area is measured from inside the edge of the button.
      expect(room + button.clientLeft + parseFloat(insetInlineEnd)).toBeGreaterThanOrEqual(0);
    }
  });

test("a status and a failure show the same icon at 16px, level with the words", async () => {
  await render(
    <>
      <StatusIndicator tone="danger">Offline</StatusIndicator>
      <DataTable
        caption="Stations"
        rows={[]}
        columns={[{ id: "name", label: "Station", value: () => "" }]}
        getId={() => ""}
        error="Connection lost."
      />
      <Alert color="danger" title="Offline" />
    </>,
  );
  const icons = [".aq-status > svg", ".aq-message > svg"].map((selector) => document.querySelector(selector)!);
  for (const icon of icons) {
    expect(box(icon).width).toBeCloseTo(16, 1);
    expect(Math.abs(middle(box(icon)) - middle(line(icon.nextElementSibling!)))).toBeLessThanOrEqual(1);
  }
  // The icon is taller than the letters and must not make the row taller than its line.
  const message = icons[1]!.parentElement!;
  expect(message.clientHeight - 24).toBe(box(icons[1]!.nextElementSibling!).height);
  const drawings = all(".aq-status path, .aq-message path, .aq-alert path").map((path) => path.getAttribute("d"));
  expect(drawings).toHaveLength(3);
  expect(new Set(drawings).size).toBe(1);
});
