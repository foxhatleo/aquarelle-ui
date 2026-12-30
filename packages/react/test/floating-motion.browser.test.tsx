import { durations } from "@aquarelle-ui/tokens";
import type { ReactNode } from "react";
import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { Button, HoverCard, Menu, Popover, type PopoverProps, Select, Tooltip } from "../src/index.js";
import { allowSystemMotion } from "./moving-parts.js";
import { render } from "./render.js";

// Real pointer moves are slow in Firefox on a busy machine.
vi.setConfig({ testTimeout: 20000 });

type Frame = { side: string; x: number; y: number; opacity: number };
/** Note where a panel is drawn in every frame, from the first one that shows it. */
function watch(selector: string) {
  const frames: Frame[] = [];
  let running = true;
  const note = () => {
    const panel = [...document.querySelectorAll<HTMLElement>(selector)].at(-1);
    if (panel) {
      const { translate, opacity } = getComputedStyle(panel);
      const [x = 0, y = 0] = translate === "none" ? [] : translate.split(" ").map(parseFloat);
      frames.push({ side: panel.dataset.position!.split("-")[0]!, x, y, opacity: Number(opacity) });
    }
    if (running) requestAnimationFrame(note);
  };
  requestAnimationFrame(note);
  return async () => {
    // Until it stands still at its place.
    await expect.poll(() => frames.at(-1)).toMatchObject({ x: 0, y: 0, opacity: 1 });
    running = false;
    return frames;
  };
}
/** The way from the first frame that shows something. Each step has to lead to the place of the panel. */
function expectSlide(frames: Frame[], side: string, axis: "x" | "y", sign: 1 | -1) {
  const shown = frames.filter(({ opacity }) => opacity > 0);
  expect(new Set(shown.map((frame) => frame.side))).toEqual(new Set([side]));
  const way = shown.map((frame) => frame[axis] * sign);
  expect(way[0]).toBeGreaterThan(0);
  for (const [i, step] of way.entries()) {
    expect(step).toBeGreaterThanOrEqual(0);
    expect(step).toBeLessThanOrEqual(i ? way[i - 1]! : 6);
  }
  expect(shown.every((frame) => frame[axis === "x" ? "y" : "x"] === 0)).toBe(true);
}

const at = (top: number, view: ReactNode) => (
  <div style={{ position: "fixed", insetBlockStart: top, insetInlineStart: 250 }}>{view}</div>
);
const popover = (props: Partial<PopoverProps> = {}) => (
  <Popover {...props}>
    <Popover.Target>
      <Button>Open</Button>
    </Popover.Target>
    <Popover.Dropdown>
      <div style={{ blockSize: 120, inlineSize: 80 }}>Calm</div>
    </Popover.Dropdown>
  </Popover>
);
const trigger = () => page.getByRole("button", { name: "Open" });

for (const { name, top, position, side, axis, sign } of [
  { name: "below its button", top: 200, position: "bottom", side: "bottom", axis: "y", sign: -1 },
  { name: "above its button", top: 300, position: "top", side: "top", axis: "y", sign: 1 },
  // There is no room on the side that it asks for.
  { name: "flipped to the top", top: 540, position: "bottom", side: "top", axis: "y", sign: 1 },
  { name: "flipped to the bottom", top: 10, position: "top", side: "bottom", axis: "y", sign: -1 },
  { name: "to the right", top: 200, position: "right", side: "right", axis: "x", sign: -1 },
  { name: "to the left", top: 200, position: "left", side: "left", axis: "x", sign: 1 },
] as const)
  test(`a popover ${name} moves away from it`, async () => {
    await page.viewport(700, 600);
    await allowSystemMotion();
    await render(at(top, popover({ position })));
    const settle = watch(".mantine-Popover-dropdown");
    await userEvent.click(trigger());
    expectSlide(await settle(), side, axis, sign);
  });

for (const direction of ["ltr", "rtl"] as const)
  test(`a menu moves down and its submenu to the side in ${direction}`, async () => {
    await page.viewport(700, 600);
    await allowSystemMotion();
    await render(
      at(
        100,
        <Menu>
          <Menu.Target>
            <Button>Open</Button>
          </Menu.Target>
          <Menu.Dropdown>
            <Menu.Sub>
              <Menu.Sub.Target>
                <Menu.Sub.Item>Move</Menu.Sub.Item>
              </Menu.Sub.Target>
              <Menu.Sub.Dropdown className="sub">
                <Menu.Item>Coast</Menu.Item>
              </Menu.Sub.Dropdown>
            </Menu.Sub>
          </Menu.Dropdown>
        </Menu>,
      ),
      { direction },
    );
    const settle = watch(".mantine-Menu-dropdown");
    await userEvent.click(trigger());
    expectSlide(await settle(), "bottom", "y", -1);
    const inner = watch(".sub");
    await userEvent.hover(page.getByRole("menuitem", { name: "Move" }));
    expectSlide(await inner(), direction === "ltr" ? "right" : "left", "x", direction === "ltr" ? -1 : 1);
  });

const card = (
  <HoverCard defaultOpened>
    <HoverCard.Target>
      <Button>Open</Button>
    </HoverCard.Target>
    <HoverCard.Dropdown>Calm</HoverCard.Dropdown>
  </HoverCard>
);

test("a panel that starts open does not move, and an open one leaves the way it came", async () => {
  await allowSystemMotion();
  const settle = watch(".mantine-Popover-dropdown, .mantine-HoverCard-dropdown");
  await render(
    <>
      {at(100, popover({ defaultOpened: true }))}
      {at(400, card)}
    </>,
  );
  const frames = await settle();
  expect(frames.filter(({ x, y, opacity }) => x || y || opacity < 1)).toEqual([]);
  const last: Frame[] = [];
  const panel = document.querySelector<HTMLElement>(".mantine-Popover-dropdown")!;
  const note = () => {
    if (!panel.isConnected) return;
    const { translate, opacity } = getComputedStyle(panel);
    last.push({ side: "", x: 0, y: parseFloat(translate.split(" ")[1] ?? "0"), opacity: Number(opacity) });
    requestAnimationFrame(note);
  };
  requestAnimationFrame(note);
  await userEvent.click(trigger().first());
  await expect.poll(() => panel.isConnected).toBe(false);
  expect(Math.min(...last.map(({ y }) => y))).toBeLessThan(0);
  expect(last.at(-1)!.opacity).toBeLessThan(0.5);
});

test("tooltips and lists of options stay where they are", async () => {
  await allowSystemMotion();
  await render(
    <>
      <Tooltip label="Calm">
        <Button>Open</Button>
      </Tooltip>
      <Select label="Region" data={["Coast", "Reef"]} />
    </>,
  );
  const tip = watch(".mantine-Select-dropdown");
  await userEvent.click(page.getByRole("combobox", { name: "Region" }));
  const frames = await tip();
  expect(frames.filter(({ x, y, opacity }) => x || y || opacity < 1)).toEqual([]);
  await userEvent.hover(trigger());
  await expect.element(page.getByRole("tooltip")).toBeVisible();
  expect(getComputedStyle(page.getByRole("tooltip").element()).translate).toBe("none");
});

test("with less motion a panel only fades", async () => {
  await render(at(100, popover()));
  const settle = watch(".mantine-Popover-dropdown");
  await userEvent.click(trigger());
  await expect.element(page.getByText("Calm")).toBeInTheDocument();
  const panel = document.querySelector(".mantine-Popover-dropdown")!;
  expect(getComputedStyle(panel).animationDuration).toBe(durations.standard / 1000 + "s");
  const frames = await settle();
  expect(frames.some(({ opacity }) => opacity < 1)).toBe(true);
  expect(frames.filter(({ x, y }) => x || y)).toEqual([]);
});
