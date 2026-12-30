import { expect, onTestFinished, test } from "vitest";
import { commands, page, server, userEvent } from "vitest/browser";

import { CodeBlock } from "../src/code/index.js";
import { ScrollArea, ScrollRegion } from "../src/index.js";
import { render, serve } from "./render.js";

import "../src/code/styles.css";
import "../src/data/styles.css";

const list = (height: number) => <div style={{ blockSize: height }}>Observations</div>;
const bar = (container: Element) => container.querySelector(".mantine-ScrollArea-thumb");

test("a scroll area shows its bar before anyone touches it", async () => {
  const long = await render(<ScrollArea h={100}>{list(400)}</ScrollArea>);
  await expect.poll(() => bar(long.container)?.checkVisibility()).toBe(true);
  const autosize = await render(<ScrollArea.Autosize mah={100}>{list(400)}</ScrollArea.Autosize>);
  await expect.poll(() => bar(autosize.container)?.checkVisibility()).toBe(true);
  const short = await render(<ScrollArea h={100}>{list(40)}</ScrollArea>);
  expect(bar(short.container)).toBeNull();
});

const wide = (width = 900, children = <button type="button">Sort</button>) => (
  <ScrollRegion label="Readings" style={{ inlineSize: 300 }}>
    <div style={{ inlineSize: width, display: "flex", justifyContent: "space-between" }}>
      <span>Station</span>
      {children}
    </div>
  </ScrollRegion>
);
const region = () => document.querySelector<HTMLElement>(".aq-scroll-region")!;
const mask = (element: Element = region()) => getComputedStyle(element).maskImage;
/** The widths of the fade before and after the part in view. Browsers leave a width of zero out at the end. */
const fades = () => {
  const lengths = mask()
    .match(/-?[\d.]+px/g)
    ?.map((length) => Math.abs(Number.parseFloat(length)));
  return lengths && [lengths[0], lengths[1] ?? 0];
};

test.each(["ltr", "rtl"])("a region fades only where more content waits in %s", async (direction) => {
  await render(<div dir={direction}>{wide()}</div>);
  const away = direction === "rtl" ? -1 : 1;
  await expect.poll(fades).toEqual([0, 24]);
  // The fade follows the reading direction.
  expect(mask()).toContain(direction === "rtl" ? "-90deg" : "90deg");
  // It grows with the first pixels, so nothing jumps when scrolling starts.
  region().scrollLeft = 10 * away;
  await expect.poll(fades).toEqual([10, 24]);
  region().scrollLeft = 200 * away;
  await expect.poll(fades).toEqual([24, 24]);
  region().scrollLeft = 600 * away;
  await expect.poll(fades).toEqual([24, 0]);
});

test("code reads from the left on a right-to-left page, so its right edge fades", async () => {
  await render(
    <div dir="rtl" style={{ inlineSize: 300 }}>
      <CodeBlock source={"const reading = { station: 'North Jetty', depth: 12 };".repeat(3)} />
    </div>,
  );
  await expect.poll(fades).toEqual([0, 24]);
  expect(region().scrollLeft).toBe(0);
  expect(mask()).toMatch(/\(90deg|to right/);
});

test("scrolling past the full fade changes no style", async () => {
  await render(wide());
  region().scrollLeft = 100;
  await expect.poll(fades).toEqual([24, 24]);
  const style = region().getAttribute("style");
  region().scrollLeft = 300;
  await new Promise((done) => region().addEventListener("scroll", done, { once: true }));
  expect(region().getAttribute("style")).toBe(style);
});

test("the fades follow the size of the content", async () => {
  const { rerender } = await render(wide());
  await expect.poll(fades).toEqual([0, 24]);
  await rerender(wide(200));
  await expect.poll(() => mask()).toBe("none");
});

test("a region inside another one has its own fades", async () => {
  await render(
    wide(
      900,
      <div data-testid="inner">
        <ScrollRegion label="Notes">Calm</ScrollRegion>
      </div>,
    ),
  );
  await expect.poll(fades).toEqual([0, 24]);
  expect(mask(document.querySelector("[data-testid=inner] .aq-scroll-region")!)).toBe("none");
});

// The other two test browsers have no such bar.
test.runIf(server.browser === "webkit").each([40, 400])(
  "a scrollbar that is always on screen stays whole beside content %i pixels high",
  async (height) => {
    await render(
      <>
        <style>{".aq-scroll-region::-webkit-scrollbar { inline-size: 15px; block-size: 15px }"}</style>
        <ScrollRegion label="Log" style={{ inlineSize: 300, blockSize: 100 }}>
          <div style={{ inlineSize: 900, blockSize: height }}>Readings</div>
        </ScrollRegion>
      </>,
    );
    expect(region().offsetWidth - region().clientWidth).toBe(height > 100 ? 15 : 0);
    expect(region().offsetHeight - region().clientHeight).toBe(15);
    expect(mask()).toBe("none");
  },
);

test("focus removes the fades, so its ring stays whole", async () => {
  await render(wide());
  await expect.poll(fades).toEqual([0, 24]);
  await userEvent.keyboard("{Tab}");
  expect(document.activeElement).toBe(region());
  expect(mask()).toBe("none");
  // The browser scrolls a control only as far as the edge, where the fade would cover it.
  (page.getByRole("button", { name: "Sort" }).element() as HTMLElement).focus();
  expect(document.activeElement!.matches(":focus-visible")).toBe(true);
  expect(mask()).toBe("none");
  (document.activeElement as HTMLElement).blur();
  await expect.poll(() => mask()).not.toBe("none");
});

test("paper has no fades", async () => {
  onTestFinished(() => commands.media("screen"));
  await render(wide());
  await expect.poll(fades).toEqual([0, 24]);
  await commands.media("print");
  expect(mask()).toBe("none");
});

test.skipIf(server.browser === "webkit")("forced colors have no fades", async () => {
  onTestFinished(() => commands.forcedColors("none"));
  await render(wide());
  await expect.poll(fades).toEqual([0, 24]);
  await commands.forcedColors("active");
  expect(mask()).toBe("none");
});

test("server markup has no fades until the page is measured", async () => {
  const { hydrate } = await serve(wide());
  expect(mask()).toBe("none");
  const problems = await hydrate();
  await expect.poll(fades).toEqual([0, 24]);
  expect(problems()).toEqual([]);
});
