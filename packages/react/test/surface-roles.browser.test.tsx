import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";

import { ColorInput, Fieldset, SegmentedControl, Tooltip } from "../src/index.js";
import { one, paint, parkPointer, schemes, token } from "./contrast.js";
import { render, serve, still } from "./render.js";

const style = (element: Element, part?: string) => getComputedStyle(element, part);
const data = [
  { label: "Map", value: "map" },
  { label: "List", value: "list" },
  { label: "Board", value: "board", disabled: true },
];
const views = { "aria-label": "View", data, ...still };
const mark = (id: string) => one(id).querySelector(".aq-segment-mark")!;
const segment = (id: string, name: string) =>
  Array.from(one(id).querySelectorAll("label")).find((label) => label.textContent === name)!;

for (const appearance of schemes) {
  test(`${appearance} tooltips use the text role and its inverse`, async () => {
    await render(
      <Tooltip opened label="Above sea level" data-testid="plain">
        <button>Elevation</button>
      </Tooltip>,
      { appearance },
    );
    const tip = style(one("plain"));
    expect([tip.backgroundColor, tip.color]).toEqual([token("--aq-text"), token("--aq-text-inverse")]);
  });

  test(`${appearance} color picker matches the other option panels`, async () => {
    await render(<ColorInput aria-label="Marker" defaultDropdownOpened classNames={{ dropdown: "panel" }} />, {
      appearance,
    });
    await expect.poll(() => document.querySelector(".panel")).not.toBeNull();
    const { backgroundColor, color, borderTopColor, boxShadow } = style(document.querySelector(".panel")!);
    expect([backgroundColor, color, borderTopColor]).toEqual(
      ["--aq-surface-raised", "--aq-text", "--aq-border"].map(token),
    );
    expect(boxShadow).toBe(paint("var(--aq-shadow-md)", "box-shadow"));
  });

  test(`${appearance} chosen segment has an edge and keeps its shadow`, async () => {
    await parkPointer();
    await render(
      <>
        <SegmentedControl {...views} data-testid="view" disabled={false} />
        <SegmentedControl {...views} data-testid="off" disabled />
        <Fieldset disabled legend="Locked">
          <SegmentedControl {...views} data-testid="locked" />
        </Fieldset>
      </>,
      { appearance },
    );
    const { outlineStyle, outlineWidth, outlineColor, boxShadow } = style(mark("view"));
    expect([outlineStyle, outlineWidth, outlineColor]).toEqual(["solid", "1px", token("--aq-border-control")]);
    if (appearance === "light") expect(boxShadow).toBe(paint("var(--aq-shadow-sm)", "box-shadow"));
    for (const id of ["off", "locked"]) expect(style(mark(id)).outlineStyle).toBe("none");
  });

  test(`${appearance} segments share the text color when chosen or hovered`, { timeout: 20000 }, async () => {
    await parkPointer();
    await render(
      <>
        <SegmentedControl {...views} data-testid="view" />
        <SegmentedControl {...views} data-testid="fixed" readOnly />
        <Fieldset disabled legend="Locked">
          <SegmentedControl {...views} data-testid="locked" />
        </Fieldset>
      </>,
      { appearance },
    );
    const text = token("--aq-text");
    const color = (id: string, name: string) => style(segment(id, name)).color;
    expect(color("view", "Map")).toBe(text);
    const rest = color("view", "List");
    expect(rest).not.toBe(text);
    await userEvent.hover(segment("view", "List"));
    await expect.poll(() => color("view", "List")).toBe(text);
    await userEvent.hover(segment("fixed", "List"));
    expect(color("fixed", "List")).toBe(rest);
    const disabled = token("--aq-text-disabled");
    for (const [id, name] of [
      ["view", "Board"],
      ["locked", "Map"],
      ["locked", "List"],
    ] as const) {
      expect(color(id, name)).toBe(disabled);
      await userEvent.hover(segment(id, name), { force: true });
      expect(color(id, name)).toBe(disabled);
    }
  });
}

test("server markup draws the same edge around the chosen segment", async () => {
  await serve(<SegmentedControl {...views} disabled={false} data-testid="view" />);
  const { outlineStyle, outlineColor } = style(segment("view", "Map"), "::before");
  expect([outlineStyle, outlineColor]).toEqual(["solid", token("--aq-border-control")]);
});
