import type { ReactNode } from "react";
import { afterEach, beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import "../src/workspace/styles.css";
import { AppShell, PageHeader } from "../src/workspace/index.js";
import { applyMedia } from "./media.js";
import { render, serve } from "./render.js";

const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
const shell = (fullPage: boolean, children: ReactNode = <p className="content">Readings</p>, style = {}) => (
  <div style={style}>
    <AppShell fullPage={fullPage} sidebar={<a href="#map">Map</a>}>
      {children}
    </AppShell>
  </div>
);
// The page around an application has no margin of its own.
beforeEach(() => {
  document.body.style.margin = "0";
});
afterEach(() => {
  document.body.style.margin = "";
});

for (const dir of ["ltr", "rtl"])
  test(`a full-page shell fills the window and keeps its content off the edges in ${dir}`, async () => {
    await page.viewport(1280, 900);
    await render(<div dir={dir}>{shell(true)}</div>);
    const [frame, rail, content, link] = [".aq-shell", ".aq-rail", ".content", ".aq-rail a"].map(box);
    expect(frame!.height).toBeGreaterThanOrEqual(900);
    expect(rail!.height).toBeCloseTo(frame!.height, 0);
    const start = (inner: DOMRect, outer: DOMRect) =>
      dir === "ltr" ? inner.left - outer.left : outer.right - inner.right;
    expect(start(rail!, frame!)).toBeCloseTo(0, 0);
    // The rail ends with its border, and the inset of the content starts there.
    expect(start(content!, frame!) - rail!.width).toBeCloseTo(24, 0);
    expect(start(link!, frame!)).toBeCloseTo(16, 0);
    expect(link!.top).toBeGreaterThanOrEqual(24);
  });

test("the navigation of a full-page shell stays in view and scrolls by itself", async () => {
  await page.viewport(1280, 900);
  await render(shell(true, <div style={{ blockSize: 3000 }}>Readings</div>));
  const { top } = box(".aq-rail a");
  window.scrollTo(0, 600);
  expect(window.scrollY).toBe(600);
  expect(box(".aq-rail a").top).toBeCloseTo(top, 0);
  const list = document.querySelector(".aq-rail a")!.parentElement!;
  list.append(Object.assign(document.createElement("div"), { style: "block-size: 2000px" }));
  expect(list.clientHeight).toBeLessThanOrEqual(900);
  expect(list.scrollHeight).toBeGreaterThan(list.clientHeight);
  window.scrollTo(0, 0);
});

test("the Navigation button and the content share one inset on a narrow page", async () => {
  await page.viewport(390, 700);
  await render(shell(true));
  const [frame, button, content] = [".aq-shell", ".aq-mobile-menu button", ".content"].map(box);
  expect(button!.left - frame!.left).toBeCloseTo(16, 0);
  expect(content!.left - frame!.left).toBeCloseTo(16, 0);
  expect(frame!.right - content!.right).toBeCloseTo(16, 0);
  expect(button!.top - frame!.top).toBeCloseTo(16, 0);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(390);
});

test("without scripts the links of a narrow full page take only the height they need", async () => {
  await page.viewport(390, 700);
  await serve(shell(true));
  applyMedia(/scripting: none/, ".aq-shell");
  expect(box(".aq-rail").height).toBeGreaterThan(0);
  expect(box(".aq-rail").height).toBeLessThan(120);
  expect(box(".aq-rail a").left).toBeCloseTo(16, 0);
});

test("a shell inside a page adds no frame", async () => {
  await page.viewport(1280, 900);
  await render(shell(false));
  expect(box(".aq-shell").height).toBeLessThan(200);
  expect(box(".content").right).toBeCloseTo(box(".aq-shell").right, 0);
});

for (const fullPage of [false, true])
  test(`--aq-rail-size sets the width of the rail when fullPage is ${fullPage}`, async () => {
    await page.viewport(1280, 900);
    const { rerender } = await render(shell(fullPage));
    expect(box(".aq-rail").width).toBeLessThan(192);
    await rerender(shell(fullPage, undefined, { "--aq-rail-size": "16rem" }));
    expect(box(".aq-rail").width).toBeCloseTo(256, 0);
  });

const inbox = (hidden = false) => (
  <AppShell sidebar={<a href="#map">Map</a>}>
    {(navigation) => (
      <>
        <div hidden={hidden}>
          <PageHeader title="March notes" order={2} description="3 field notes" actions={navigation} />
        </div>
        <p className="content">Readings</p>
      </>
    )}
  </AppShell>
);
for (const direction of ["ltr", "rtl"] as const)
  test(`a page can put the Navigation button in the row of its title in ${direction}`, async () => {
    await page.viewport(320, 700);
    const { container } = await render(inbox(), { direction });
    expect(container.querySelectorAll(".aq-mobile-menu")).toHaveLength(1);
    const [frame, title, button] = [".aq-shell", ".aq-page-head h2", ".aq-mobile-menu button"].map(box);
    expect(title!.top).toBeCloseTo(frame!.top, 0);
    expect(button!.top).toBeLessThan(title!.bottom);
    expect(direction === "ltr" ? button!.right : button!.left).toBeCloseTo(
      direction === "ltr" ? frame!.right : frame!.left,
      0,
    );
    await userEvent.click(page.getByRole("button", { name: "Navigation" }));
    await expect.element(page.getByRole("dialog", { name: "Navigation" })).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await expect.element(page.getByRole("button", { name: "Navigation" })).toHaveFocus();
    await page.viewport(1000, 700);
    expect(document.querySelector(".aq-mobile-menu")!.getClientRects()).toHaveLength(0);
    await expect.element(page.getByRole("navigation").getByRole("link", { name: "Map" })).toBeVisible();
  });

test("a Navigation button that arrives after the first render opens the links and keeps focus", async () => {
  await page.viewport(320, 700);
  const { rerender } = await render(
    <AppShell sidebar={<a href="#map">Map</a>}>{() => <p className="content">Loading</p>}</AppShell>,
  );
  await rerender(inbox());
  const button = page.getByRole("button", { name: "Navigation" });
  await userEvent.click(button);
  await expect.element(page.getByRole("dialog").getByRole("link", { name: "Map" })).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.element(button).toHaveFocus();
  // The button goes away on a wide page, so its focus moves to the content.
  await page.viewport(1000, 700);
  await expect.poll(() => document.activeElement).toBe(document.querySelector(".aq-shell-main"));
});

test("a page that hides its row with the Navigation button stays narrow", async () => {
  await page.viewport(320, 700);
  const { rerender } = await render(inbox());
  await expect.poll(() => document.querySelector(".aq-rail a")).toBeNull();
  await rerender(inbox(true));
  for (let frame = 0; frame < 3; frame++) await new Promise(requestAnimationFrame);
  // Links that no reader can see would still be in the page.
  expect(document.querySelector(".aq-rail a")).toBeNull();
});
