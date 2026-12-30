import type { ComponentProps } from "react";
import { expect, onTestFinished, test } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

import { NavLink } from "../src/index.js";
import { blend, one, parkPointer, schemes, token } from "./contrast.js";
import { render, serve } from "./render.js";

/** The link of a router knows by itself whether it leads to the current page. NavLink never sees the attribute. */
const RouterLink = ({ children, ...props }: ComponentProps<"a">) => (
  <a {...props} aria-current="page">
    {children}
  </a>
);
const links = (
  <nav aria-label="Survey">
    <NavLink href="#log" label="Log" description="12 records" data-testid="plain" />
    <NavLink href="#reef" label="Reef" description="4 records" aria-current="page" data-testid="page" />
    <NavLink component={RouterLink} href="#dune" label="Dune" data-testid="routed" />
    <NavLink component="button" label="Folder" active aria-current="true" data-testid="place" />
    <NavLink href="#section" label="Section" aria-current="location" data-testid="location" />
    <NavLink component="button" label="Note" description="Draft" active aria-pressed data-testid="chosen" />
    <NavLink href="#off" label="Off" aria-current={false} data-testid="off" />
  </nav>
);
const weight = (id: string, text: string) =>
  getComputedStyle(Array.from(one(id).querySelectorAll("span")).find((part) => part.textContent === text)!).fontWeight;
const fill = (id: string) => getComputedStyle(one(id)).backgroundColor;
const chosen = ["page", "routed", "place", "location", "chosen"];

for (const appearance of schemes) {
  test(`${appearance} chosen and current links have a fill and a heavier label, and no bar`, async () => {
    await render(links, { appearance });
    expect(["Log", "Off"].map((name) => weight(name === "Log" ? "plain" : "off", name))).toEqual(["400", "400"]);
    expect([weight("page", "Reef"), weight("place", "Folder"), weight("chosen", "Note")]).toEqual(Array(3).fill("600"));
    expect([weight("location", "Section"), weight("routed", "Dune")]).toEqual(["600", "600"]);
    // The quiet line below keeps its weight.
    expect([weight("page", "4 records"), weight("chosen", "Draft")]).toEqual(["400", "400"]);
    for (const id of chosen) expect.soft(fill(id), id).toBe(token("--aq-accent-subtle"));
    for (const id of ["plain", "off"]) expect.soft(blend(fill(id)), id).toEqual(blend("transparent"));
    for (const id of ["plain", "off", ...chosen]) {
      const { borderStyle, boxShadow, outlineStyle } = getComputedStyle(one(id));
      expect.soft([borderStyle, boxShadow, outlineStyle], id).toEqual(["none", "none", "none"]);
      expect.soft(getComputedStyle(one(id), "::before").content, id).toBe("none");
    }
  });

  test(`${appearance} the current link differs from a hovered one without color`, async () => {
    await render(links, { appearance });
    await userEvent.hover(one("plain"));
    await expect.poll(() => fill("plain")).toBe(token("--aq-surface-hover"));
    for (const id of chosen) expect.soft(fill(id), id).not.toBe(fill("plain"));
    expect([weight("plain", "Log"), weight("page", "Reef")]).toEqual(["400", "600"]);
    // Chosen links keep their own fill under the pointer.
    await userEvent.hover(one("routed"));
    await expect.poll(() => fill("plain")).not.toBe(token("--aq-surface-hover"));
    expect(fill("routed")).not.toBe(token("--aq-surface-hover"));
    // The words do not move when a page becomes the current one.
    const start = (id: string) => one(id).querySelector("span")!.getBoundingClientRect().left;
    expect(start("page")).toBeCloseTo(start("plain"), 1);
    expect(one("page").getBoundingClientRect().height).toBe(one("plain").getBoundingClientRect().height);
    await parkPointer();
  });
}

// WebKit has no such mode.
test.skipIf(server.browser === "webkit")("forced colors outline every chosen link and no other", async () => {
  onTestFinished(() => commands.forcedColors("none"));
  await render(links);
  await commands.forcedColors("active");
  const outline = (id: string) => getComputedStyle(one(id)).outlineStyle;
  expect(["plain", "off"].map(outline)).toEqual(["none", "none"]);
  expect(chosen.map(outline)).toEqual(chosen.map(() => "solid"));
});

test("assistive technology learns which link is current from its attribute", async () => {
  await render(links);
  const current = (id: string) => one(id).getAttribute("aria-current");
  expect(["plain", "page", "place", "location", "chosen"].map(current)).toEqual([
    null,
    "page",
    "true",
    "location",
    null,
  ]);
});

test("links follow the corners of other controls", async () => {
  const { rerender } = await render(links);
  expect(getComputedStyle(one("plain")).borderRadius).toBe("8px");
  await rerender(links, { radius: "xl" });
  expect(getComputedStyle(one("page")).borderRadius).toBe("16px");
});

test("server markup marks the current page", async () => {
  await serve(links);
  expect(fill("page")).toBe(token("--aq-accent-subtle"));
  expect(weight("page", "Reef")).toBe("600");
});
