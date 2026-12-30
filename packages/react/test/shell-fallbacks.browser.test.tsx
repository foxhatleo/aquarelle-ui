import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import "../src/workspace/styles.css";
import { AppShell, SplitView } from "../src/workspace/index.js";
import { applyMedia } from "./media.js";
import { render, serve } from "./render.js";

const shell = (
  <AppShell sidebar={<a href="#map">Map</a>}>
    <SplitView label="List width" primary={<a href="#pier">Pier</a>}>
      Readings
    </SplitView>
  </AppShell>
);
const active = () => document.activeElement as HTMLElement;

test("the places that receive focus without being controls show no frame", async () => {
  await page.viewport(1000, 800);
  await render(shell);
  // Tab passes over links in WebKit, unless the reader has changed a setting.
  (page.getByRole("link", { name: "Skip navigation" }).element() as HTMLElement).focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => active().tabIndex).toBe(-1);
  expect(active()).toContainElement(page.getByRole("separator").element() as HTMLElement);
  expect(active().matches(":focus-visible")).toBe(true);
  expect(getComputedStyle(active()).outlineStyle).toBe("none");
  // The divider passes its focus to the split when a narrow layout removes it.
  (page.getByRole("separator").element() as HTMLElement).focus();
  await page.viewport(390, 800);
  await expect.poll(() => active().className).toBe("aq-split");
  expect(active().matches(":focus-visible")).toBe(true);
  expect(getComputedStyle(active()).outlineStyle).toBe("none");
});

test("a narrow page without scripts shows its navigation above the content", async () => {
  await page.viewport(390, 800);
  // Markup from the server that nothing hydrates, as in a browser without scripts.
  const { container } = await serve(shell);
  const menu = container.querySelector(".aq-mobile-menu")!;
  const links = container.querySelector(".aq-rail a")!;
  expect(links.getClientRects()).toHaveLength(0);
  expect(menu.getClientRects()).toHaveLength(1);
  applyMedia(/scripting: none/, ".aq-shell");
  expect(links.getClientRects()).toHaveLength(1);
  expect(menu.getClientRects()).toHaveLength(0);
  const [rail, main] = [".aq-rail", "[tabindex='-1']"].map((part) =>
    container.querySelector(part)!.getBoundingClientRect(),
  );
  expect(rail!.width).toBeCloseTo(main!.width, 0);
  expect(main!.top).toBeGreaterThanOrEqual(rail!.bottom);
});
