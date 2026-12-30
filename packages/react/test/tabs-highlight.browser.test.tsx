import { beforeEach, expect, test } from "vitest";
import { commands, page, userEvent } from "vitest/browser";

import { Tabs, type TabsProps } from "../src/index.js";
import { all, token } from "./contrast.js";
import { render, serve } from "./render.js";

const names = ["Notes", "Photographs", "Map"];
const tabs = (props: Partial<TabsProps> = {}, labels = names) => (
  <Tabs defaultValue="Notes" {...props}>
    <Tabs.List aria-label="Collection">
      {labels.map((name) => (
        <Tabs.Tab value={name.split(" ")[0]!} key={name.split(" ")[0]}>
          {name}
        </Tabs.Tab>
      ))}
    </Tabs.List>
  </Tabs>
);
const tab = (name: string) => all("[role=tab]").find((item) => item.textContent!.startsWith(name)) as HTMLElement;
/** Every movement of a highlight. The fading fill of a hovered tab is not one of them. */
const moves = () => document.getAnimations().filter(({ effect }) => (effect as KeyframeEffect).pseudoElement);
const mark = (name: string) => getComputedStyle(tab(name), "::after");
const settle = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
/** Stop at the start of the movement, where the highlight still has the place and the size of the tab before. */
async function movement() {
  await expect.poll(() => moves().length).toBe(1);
  const [run] = moves();
  run!.pause();
  return run!;
}
/** The highlight covers its tab along the list. */
function expectAt(name: string, vertical = false) {
  const { width, height } = tab(name).getBoundingClientRect();
  const style = mark(name);
  expect(style.content).toBe('""');
  expect(parseFloat(vertical ? style.top : style.left)).toBeCloseTo(0, 1);
  expect(parseFloat(vertical ? style.height : style.width)).toBeCloseTo(vertical ? height : width, 1);
}

beforeEach(async () => {
  await page.viewport(800, 700);
  await commands.motion("no-preference");
  return () => commands.motion("reduce");
});

for (const direction of ["ltr", "rtl"] as const)
  for (const props of [
    {},
    { inverted: true },
    { variant: "pills" },
    { orientation: "vertical" },
    { orientation: "vertical", variant: "pills" },
  ] as const)
    test(`the highlight slides to the new tab in ${direction} with ${JSON.stringify(props)}`, async () => {
      const vertical = "orientation" in props;
      await render(tabs(props), { direction });
      expectAt("Notes", vertical);
      tab("Map").click();
      const run = await movement();
      expect(run.effect!.getTiming()).toMatchObject({ duration: 180, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
      run.currentTime = 0;
      const [from, to] = [tab("Notes"), tab("Map")].map((item) => item.getBoundingClientRect());
      const style = mark("Map");
      if (vertical) {
        expect(parseFloat(style.top)).toBeCloseTo(from!.top - to!.top, 0);
        expect(parseFloat(style.height)).toBeCloseTo(from!.height, 0);
      } else {
        expect(parseFloat(style.left)).toBeCloseTo(from!.left - to!.left, 0);
        expect(parseFloat(style.width)).toBeCloseTo(from!.width, 0);
      }
      run.finish();
      expectAt("Map", vertical);
      expect(mark("Notes").content).toBe("none");
    });

test("a new choice on the way goes on from where the highlight is", async () => {
  await render(tabs());
  tab("Map").click();
  const run = await movement();
  run.currentTime = 40;
  const at = tab("Map").getBoundingClientRect().left + parseFloat(mark("Map").left);
  run.play();
  tab("Photographs").click();
  await expect.poll(() => mark("Photographs").content).toBe('""');
  const next = moves().find(({ effect }) => (effect as KeyframeEffect).target === tab("Photographs"))!;
  next.pause();
  next.currentTime = 0;
  const start = tab("Photographs").getBoundingClientRect().left + parseFloat(mark("Photographs").left);
  // Between the first tab and the place where it was a moment ago, never back on the first tab.
  expect(start).toBeGreaterThan(at - 1);
  expect(start).toBeLessThan(tab("Map").getBoundingClientRect().left + 1);
});

test("an arrow key moves the highlight as a click does, and the ring stays above it", async () => {
  await render(tabs({ variant: "pills" }));
  tab("Notes").focus();
  await userEvent.keyboard("{ArrowRight}");
  await expect.poll(() => tab("Photographs").getAttribute("aria-selected")).toBe("true");
  await expect.poll(() => moves().length).toBe(0);
  expectAt("Photographs");
  expect(document.activeElement).toBe(tab("Photographs"));
  expect(getComputedStyle(tab("Photographs")).outlineStyle).toBe("solid");
  expect(mark("Photographs").zIndex).toBe("-1");
});

test("the labels of pills change their color as long as the pill moves", async () => {
  const { rerender } = await render(tabs({ variant: "pills" }));
  const times = () => {
    const { transitionProperty, transitionDuration } = getComputedStyle(tab("Map"));
    return [transitionProperty, transitionDuration];
  };
  expect(times()).toEqual(["background-color, color", "0.12s, 0.18s"]);
  await rerender(tabs());
  expect(times()).toEqual(["background-color, color", "0.12s, 0.12s"]);
  await commands.motion("reduce");
  await rerender(tabs({ variant: "pills" }));
  expect(times()[0]).toBe("none");
});

test("nothing moves on load, with a new size, with other tabs or without a new choice", async () => {
  const asked: (string | null)[] = [];
  const controlled = (value: string, labels = names) =>
    tabs({ defaultValue: null, value, onChange: (next) => asked.push(next) }, labels);
  const { rerender } = await render(controlled("Map"));
  const still = async (name = "Map") => {
    await settle();
    expect(moves()).toEqual([]);
    expectAt(name);
  };
  await still();
  await page.viewport(500, 700);
  await still();
  await rerender(controlled("Map", ["Notes of March", "Photographs", "Map of the coast"]));
  await still();
  await rerender(controlled("Map", ["Drafts", ...names]));
  await still();
  await rerender(controlled("Map", ["Map", "Drafts"]));
  await still();
  // The current tab goes away, so the highlight has no place to come from.
  await rerender(controlled("Drafts", ["Notes", "Drafts"]));
  await still("Drafts");
  // The application refuses this one.
  tab("Notes").click();
  await still("Drafts");
  expect(asked).toEqual(["Notes"]);
});

test("the highlight jumps to another row, and an outlined tab takes its box along", async () => {
  const { rerender } = await render(<div style={{ inlineSize: 220 }}>{tabs()}</div>);
  expect(tab("Map").offsetTop).toBeGreaterThan(tab("Notes").offsetTop);
  tab("Map").click();
  await expect.poll(() => mark("Map").content).toBe('""');
  expect(moves()).toEqual([]);
  expectAt("Map");
  await rerender(<div key="outline">{tabs({ variant: "outline" })}</div>);
  tab("Map").click();
  await expect.poll(() => tab("Map").getAttribute("aria-selected")).toBe("true");
  await settle();
  expect(moves()).toEqual([]);
});

test("reduced motion moves the highlight at once", async () => {
  await commands.motion("reduce");
  await render(tabs());
  tab("Map").click();
  await expect.poll(() => mark("Map").content).toBe('""');
  await settle();
  expect(moves()).toEqual([]);
  expectAt("Map");
});

test("server markup shows the highlight, and hydration does not move it", async () => {
  const { hydrate } = await serve(
    <>
      {tabs({ value: "Map" })}
      {tabs({ defaultValue: "Photographs", variant: "pills" })}
    </>,
  );
  const look = () =>
    all("[role=tab][aria-selected=true]").map((item) => {
      const { backgroundColor, borderBottomColor, borderBottomWidth: line } = getComputedStyle(item, "::after");
      return [item.textContent, line === "0px" ? backgroundColor : borderBottomColor, line];
    });
  const before = look();
  expect(before).toEqual([
    ["Map", token("--aq-accent-fill"), "2px"],
    ["Photographs", token("--aq-accent-fill"), "0px"],
  ]);
  const problems = await hydrate();
  await settle();
  expect(problems()).toEqual([]);
  expect(moves()).toEqual([]);
  expect(look()).toEqual(before);
});

test("an application's own ref still receives the list", async () => {
  const seen: (Element | null)[] = [];
  const { unmount } = await render(
    <Tabs defaultValue="Notes">
      <Tabs.List ref={(list) => void seen.push(list)}>
        <Tabs.Tab value="Notes">Notes</Tabs.Tab>
      </Tabs.List>
    </Tabs>,
  );
  expect(seen.at(-1)).toBe(all("[role=tablist]")[0]);
  await unmount();
  expect(seen.at(-1)).toBeNull();
});
