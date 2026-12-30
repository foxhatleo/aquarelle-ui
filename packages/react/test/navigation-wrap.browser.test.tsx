import type { ReactNode } from "react";
import { beforeEach, expect, test } from "vitest";
import { page } from "vitest/browser";

import { Alert, Anchor, Breadcrumbs, Drawer, Group, Modal, Pagination, Stepper, Tabs } from "../src/index.js";
import { applyMedia } from "./media.js";
import { instant, render } from "./render.js";

const all = (selector: string) => Array.from(document.querySelectorAll<HTMLElement>(selector));
const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
/** The box of the text itself, which can be narrower than its element. */
const text = (element: Element) => {
  const range = document.createRange();
  range.selectNodeContents(element);
  return range.getBoundingClientRect();
};
const middle = ({ top, height }: DOMRect) => top + height / 2;
const visible = (element: HTMLElement) => element.offsetHeight > 0;
const phone = (children: ReactNode) => <div style={{ inlineSize: 343 }}>{children}</div>;

beforeEach(() => page.viewport(375, 800));

test("the close button of an alert is large enough, level with the title and adds no height", async () => {
  await render(
    <>
      <Alert title="Check the code" className="with" withCloseButton closeButtonLabel="Dismiss">
        Use another one.
      </Alert>
      <Alert title="Check the code" className="without">
        Use another one.
      </Alert>
    </>,
  );
  const close = box(".with button");
  expect([close.width, close.height]).toEqual([28, 28]);
  const title = text(document.querySelector(".with span[id]")!);
  expect(Math.abs(middle(close) - middle(title))).toBeLessThanOrEqual(1);
  expect(box(".with").height).toBe(box(".without").height);
});

const trail = ["All stations", "Northern coast", "Harbours and piers", "East Pier", "Winter survey 2026"];
const crumbs = (
  <Breadcrumbs>
    {trail.map((name) => (
      <Anchor key={name} href={"#" + name}>
        {name}
      </Anchor>
    ))}
  </Breadcrumbs>
);

test("rows of a wrapped breadcrumb trail keep apart, more so on touch", async () => {
  await render(
    <>
      {phone(crumbs)}
      <div style={{ fontSize: 12 }} className="small">
        <Breadcrumbs>
          <Anchor href="#small" fz="xs">
            Coast
          </Anchor>
        </Breadcrumbs>
      </div>
    </>,
  );
  const rows = () =>
    [...new Set(all("a:not(.small a)").map((link) => link.getBoundingClientRect().top))].toSorted((a, b) => a - b);
  const steps = () =>
    rows()
      .slice(1)
      .map((top, index) => top - rows()[index]!);
  expect(steps().length).toBeGreaterThan(0);
  // A line of 21px and the gap, so that a circle of 24px around each link meets no other.
  for (const step of steps()) expect(step).toBeGreaterThanOrEqual(29);
  for (const link of all("a:not(.small a)")) expect(link.offsetHeight).toBeGreaterThanOrEqual(21);
  applyMedia(/coarse/, ".aq-crumb");
  for (const link of all("a")) expect(link.offsetHeight).toBeGreaterThanOrEqual(44);
});

test("one long breadcrumb wraps inside a narrow page", async () => {
  await render(
    <div style={{ inlineSize: 288 }}>
      <Breadcrumbs>
        <Anchor href="#all">All stations of the northern coast between the harbour and the lighthouse</Anchor>
        <span>Geschwindigkeitsbegrenzungsaufhebungsverordnung</span>
      </Breadcrumbs>
    </div>,
  );
  for (const item of all("a, a ~ span")) expect(item.getBoundingClientRect().right).toBeLessThanOrEqual(288 + 8);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(375);
});

test("pagination counts pages on one row of a phone, also inside a group", async () => {
  await render(
    <>
      <Pagination total={12} defaultValue={6} className="alone" />
      <Group>
        <Pagination total={12} defaultValue={6} className="grouped" />
      </Group>
    </>,
  );
  for (const name of [".alone", ".grouped"]) {
    const shown = all(name + " button").filter(visible);
    expect(shown.map((button) => button.getAttribute("aria-label"))).toEqual(["Previous page", "Next page"]);
    expect(shown[0]!.getBoundingClientRect().top).toBe(shown[1]!.getBoundingClientRect().top);
    expect(document.querySelector<HTMLElement>(name)!.innerText).toContain("Page 6 of 12");
    expect(box(name).width).toBeGreaterThan(100);
  }
  await page.viewport(1000, 800);
  for (const name of [".alone", ".grouped"]) {
    expect(document.querySelector<HTMLElement>(name)!.innerText).not.toContain("Page 6");
    const tops = all(name + " button").map((button) => button.getBoundingClientRect().top);
    expect(tops.length).toBeGreaterThan(5);
    expect(new Set(tops).size).toBe(1);
  }
});

test("the first and last page share a row with the others on a narrow touch screen", async () => {
  await page.viewport(320, 800);
  await render(
    <div style={{ inlineSize: 254 }}>
      <Pagination total={120} defaultValue={120} withEdges />
    </div>,
  );
  applyMedia(/pointer: coarse/, "");
  const shown = all("button").filter(visible);
  expect(shown.map((button) => button.getAttribute("aria-label"))).toEqual([
    "First page",
    "Previous page",
    "Next page",
    "Last page",
  ]);
  expect(new Set(shown.map((button) => button.getBoundingClientRect().top)).size).toBe(1);
  // The count stays in view, above the buttons.
  const count = page.getByText("Page 120 of 120").element().getBoundingClientRect();
  expect(count.height).toBeGreaterThan(0);
  expect(count.bottom).toBeLessThanOrEqual(shown[0]!.getBoundingClientRect().top);
  expect(document.documentElement.scrollWidth).toBe(320);
});

test("the provider translates the page count, and the numbers stay on request", async () => {
  await render(
    <>
      <Pagination total={12} defaultValue={6} className="count" />
      <Pagination total={3} layout="default" className="numbers" />
      <Pagination.Root total={12} defaultValue={4}>
        <Pagination.Label display="flex" className="part" />
      </Pagination.Root>
    </>,
    { labels: { pagination: { position: (at, pages) => `Seite ${at} von ${pages}` } } },
  );
  expect(document.querySelector<HTMLElement>(".count")!.innerText).toContain("Seite 6 von 12");
  expect(document.querySelector<HTMLElement>(".numbers")!.innerText).toMatch(/1\s*2\s*3/);
  expect(document.querySelector(".part")!.textContent).toBe("Seite 4 von 12");
});

const steps = (orientation: "horizontal" | "vertical" = "horizontal") => (
  <Stepper defaultActive={1} orientation={orientation}>
    <Stepper.Step label="Collect" description="Station details" />
    <Stepper.Step label="Review" description="Names and dates" />
    <Stepper.Step label="Publish" description="Share it" />
  </Stepper>
);
for (const direction of ["ltr", "rtl"] as const)
  test(`the steps of a narrow stepper form one column without connectors in ${direction}`, async () => {
    await render(
      <div dir={direction}>
        {phone(steps())}
        <Group className="group">{steps()}</Group>
      </div>,
    );
    const [first, second, third] = all("button").map((step) => step.getBoundingClientRect());
    const start = (rect: DOMRect) => (direction === "rtl" ? rect.right : rect.left);
    expect([start(second!), start(third!)]).toEqual([start(first!), start(first!)]);
    expect(second!.top).toBeGreaterThanOrEqual(first!.bottom + 8);
    expect(all(".mantine-Stepper-separator").filter(visible)).toEqual([]);
    expect(all("button").every(visible)).toBe(true);
  });

for (const place of [{ labelPosition: "bottom" }, { iconPosition: "right" }] as const)
  test(`icons of a narrow stepper line up with ${JSON.stringify(place)}`, async () => {
    await render(
      phone(
        <Stepper defaultActive={1} {...place}>
          <Stepper.Step label="Collect" />
          <Stepper.Step label="Review" description="Names and dates of every station" />
        </Stepper>,
      ),
    );
    const [first, second] = all(".mantine-Stepper-stepIcon").map((icon) => icon.getBoundingClientRect());
    expect(first!.left).toBeCloseTo(second!.left, 0);
    expect(second!.top).toBeGreaterThan(first!.bottom);
  });

test("a wide stepper keeps its row and connectors, and a vertical one its line", async () => {
  await page.viewport(1000, 800);
  await render(
    <>
      <div className="row">{steps()}</div>
      <div className="column" style={{ inlineSize: 300 }}>
        {steps("vertical")}
      </div>
    </>,
  );
  const row = all(".row button").map((step) => step.getBoundingClientRect().top);
  expect(new Set(row).size).toBe(1);
  expect(all(".row .mantine-Stepper-separator").filter(visible)).toHaveLength(2);
  expect(all(".column .mantine-Stepper-verticalSeparator").filter(visible)).toHaveLength(2);
  // On touch the steps keep the room for that line, and the last one is as high as a finger needs.
  const column = () => all(".column button").map((step) => step.getBoundingClientRect());
  const before = column();
  applyMedia(/pointer: coarse/, ".aq-step-button");
  const lines = all(".column .mantine-Stepper-verticalSeparator").filter(visible);
  for (const [index, { top, bottom, height }] of column().entries()) {
    expect(height).toBeGreaterThanOrEqual(Math.max(44, before[index]!.height));
    if (index < 2) expect(bottom - lines[index]!.getBoundingClientRect().top).toBeGreaterThan(10);
    if (index) expect(top).toBeGreaterThanOrEqual(before[index]!.top);
  }
});

test("a stepper keeps its own width where the space fits its content", async () => {
  await page.viewport(1000, 800);
  await render(
    <>
      <div style={{ display: "flex" }}>
        <div className="item">{steps()}</div>
      </div>
      <Modal opened onClose={() => {}} size="auto" title="Import" {...instant}>
        <div className="dialog">{steps()}</div>
      </Modal>
    </>,
  );
  for (const place of [".item", ".dialog"]) {
    const row = all(place + " button").map((step) => step.getBoundingClientRect());
    expect.soft(new Set(row.map(({ top }) => top)).size, place).toBe(1);
    expect.soft(box(place).width, place).toBeGreaterThan(row.reduce((sum, { width }) => sum + width, 0));
  }
});

for (const direction of ["ltr", "rtl"] as const)
  test(`labels of vertical tabs share a starting edge in ${direction}`, async () => {
    const tabs = (orientation: "vertical" | "horizontal") => (
      <Tabs defaultValue="notes" orientation={orientation} className={orientation}>
        <Tabs.List grow>
          <Tabs.Tab value="notes">Notes</Tabs.Tab>
          <Tabs.Tab value="media">Photographs and drawings</Tabs.Tab>
        </Tabs.List>
      </Tabs>
    );
    await render(
      <div dir={direction}>
        {tabs("vertical")}
        {tabs("horizontal")}
      </div>,
    );
    const edges = all(".vertical .mantine-Tabs-tabLabel").map((label) => {
      const { left, right } = text(label);
      return direction === "rtl" ? right : left;
    });
    expect(Math.abs(edges[0]! - edges[1]!)).toBeLessThan(1);
    expect(getComputedStyle(document.querySelector(".horizontal .mantine-Tabs-tabLabel")!).textAlign).toBe("center");
  });

test("labels of vertical tabs wrap on a phone and stay whole beside a long panel", async () => {
  const tabs = (
    <Tabs defaultValue="media" orientation="vertical">
      <Tabs.List>
        <Tabs.Tab value="notes">Notes</Tabs.Tab>
        <Tabs.Tab value="media">Photographs and drawings of the northern stations</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="media">{"Every photograph has a date and a station. ".repeat(20)}</Tabs.Panel>
    </Tabs>
  );
  await page.viewport(320, 700);
  await render(tabs);
  const label = () => all(".mantine-Tabs-tabLabel")[1]!;
  const height = () => Math.round(label().offsetHeight / parseFloat(getComputedStyle(label()).lineHeight));
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
  expect(height()).toBeGreaterThan(1);
  expect(box("[role=tabpanel]").width).toBeGreaterThan(120);
  await page.viewport(900, 700);
  expect(height()).toBe(1);
});

const long = "Review the imported observations from every northern station";
for (const Dialog of [Modal, Drawer])
  test(`the close button stays beside the first line of a wrapped ${Dialog === Modal ? "modal" : "drawer"} title`, async () => {
    const shown = { opened: true, onClose: () => {}, transitionProps: { duration: 0 } };
    const { rerender } = await render(<Dialog {...shown} title={long} />);
    const measure = () => {
      const header = box("header");
      const title = document.querySelector("h2")!;
      const line = parseFloat(getComputedStyle(title).lineHeight);
      const close = box("header button");
      return {
        lines: Math.round(title.getBoundingClientRect().height / line),
        top: close.top - header.top,
        offset: middle(close) - (title.getBoundingClientRect().top + line / 2),
      };
    };
    const wrapped = measure();
    expect(wrapped.lines).toBeGreaterThan(1);
    expect(Math.abs(wrapped.offset)).toBeLessThan(1);
    await rerender(<Dialog {...shown} title="Review" />);
    const single = measure();
    expect(single.lines).toBe(1);
    expect(wrapped.top).toBeCloseTo(single.top, 1);
    // Touch makes the button taller, which must not move it from the line or grow the header.
    const height = box("header").height;
    document.querySelector<HTMLElement>("header button")!.style.setProperty("--cb-size", "44px");
    expect(Math.abs(measure().offset)).toBeLessThan(1);
    expect(box("header").height).toBeCloseTo(height, 1);
  });
