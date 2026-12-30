import { beforeEach, expect, test } from "vitest";
import { page } from "vitest/browser";

import { EmptyState, Modal, Title } from "../src/index.js";
import { token } from "./contrast.js";
import { render } from "./render.js";

const orders = [1, 2, 3, 4, 5, 6] as const;
const style = (selector: string) => getComputedStyle(document.querySelector(selector)!);
const tracking = (selector: string) => {
  const { letterSpacing, fontSize } = style(selector);
  return letterSpacing === "normal" ? 0 : parseFloat(letterSpacing) / parseFloat(fontSize);
};

beforeEach(() => page.viewport(1280, 800));

for (const width of [375, 1280]) {
  test(`each serif title is larger than the next one and than interface text at ${width}px`, async () => {
    await page.viewport(width, 800);
    await render(orders.map((order) => <Title key={order} order={order}>{`Level ${order}`}</Title>));
    const sizes = orders.map((order) => parseFloat(style("h" + order).fontSize));
    for (const [index, size] of sizes.slice(1).entries()) expect(size).toBeLessThan(sizes[index]!);
    // The serif has a low x-height. Below this size it looks smaller than the sans text under it.
    expect(sizes[3]).toBeGreaterThanOrEqual(20);
    expect(sizes[4]).toBe(16);
  });
}

test("the two lowest titles use the sans face, and the last one is muted", async () => {
  await render(
    <>
      {orders.map((order) => (
        <Title key={order} order={order}>{`Level ${order}`}</Title>
      ))}
      <i style={{ fontFamily: "var(--aq-font-sans)" }} />
      <b style={{ fontFamily: "var(--aq-font-serif)" }} />
    </>,
  );
  const [sans, serif] = [style("i").fontFamily, style("b").fontFamily];
  const faces = orders.map((order) => style("h" + order).fontFamily);
  expect(faces).toEqual([serif, serif, serif, serif, sans, sans]);
  expect(style("h5").color).toBe(token("--aq-text"));
  expect(style("h6").color).toBe(token("--aq-text-muted"));
  expect(orders.map((order) => style("h" + order).fontWeight)).toEqual(orders.map(() => "600"));
});

test("large serif titles are set tighter, in a dialog too", async () => {
  await render(
    <>
      {orders.map((order) => (
        <Title key={order} order={order}>{`Level ${order}`}</Title>
      ))}
      <Modal opened onClose={() => {}} title="Review" classNames={{ title: "dialog-title" }} />
    </>,
  );
  const [first, second, third, ...rest] = orders.map((order) => tracking("h" + order));
  expect(first).toBeCloseTo(-0.025, 3);
  expect(second).toBeCloseTo(-0.015, 3);
  expect(third).toBeCloseTo(-0.005, 3);
  expect(rest).toEqual([0, 0, 0]);
  expect(tracking(".dialog-title")).toBeCloseTo(-0.005, 3);
});

test("an empty state's sans title stays below a serif title of the third level", async () => {
  await render(
    <>
      <EmptyState title="No observations yet" order={2}>
        Import a survey file.
      </EmptyState>
      <Title order={3} />
      <Title order={4} />
    </>,
  );
  expect(style("h2").fontSize).toBe(style("h4").fontSize);
  expect(parseFloat(style("h2").fontSize)).toBeLessThan(parseFloat(style("h3").fontSize));
});

test("a title that borrows the size of another level looks like that level", async () => {
  await render(
    <>
      <Title order={1} size="h2" className="borrowed" />
      <Title order={2} className="second" />
      <Title order={2} size="h6" className="small" />
      <Title order={6} className="sixth" />
    </>,
  );
  const look = (selector: string) => {
    const { fontSize, fontFamily, letterSpacing, color } = style(selector);
    return { fontSize, fontFamily, letterSpacing, color };
  };
  expect(look(".borrowed")).toEqual(look(".second"));
  expect(look(".small")).toEqual(look(".sixth"));
});

test("a low title keeps its face and color at a text size", async () => {
  const sizes = ["xs", "sm", "md", 14];
  await render(
    <>
      <Title order={5} />
      <Title order={6} />
      {sizes.map((size) => (
        <section key={size}>
          <Title order={5} size={size} />
          <Title order={6} size={size} />
        </section>
      ))}
    </>,
  );
  const look = (title: Element) => [getComputedStyle(title).fontFamily, getComputedStyle(title).color];
  for (const level of ["h5", "h6"]) {
    const [plain, ...sized] = Array.from(document.querySelectorAll(level)).map(look);
    expect(sized).toEqual(sizes.map(() => plain));
  }
});

// Tight spacing makes dense characters touch and breaks the joins of connected scripts.
test.each(["zh-Hans", "ja", "ko", "ar", "fa", "ur-PK"])("%s titles keep their normal spacing", async (lang) => {
  await render(
    <>
      <Title lang={lang}>North Jetty</Title>
      <Title order={2}>
        North <span lang={lang}>Jetty</span>
      </Title>
      <Modal opened onClose={() => {}} title="Review" lang={lang} classNames={{ title: "dialog-title" }} />
      <Modal
        opened
        onClose={() => {}}
        title={
          <>
            Review <bdi lang={lang}>Jetty</bdi>
          </>
        }
      />
    </>,
  );
  expect(style("h1").letterSpacing).toBe("normal");
  expect(style("h2 span").letterSpacing).toBe("normal");
  expect(tracking("h2:not(.dialog-title)")).toBeLessThan(0);
  expect(style(".dialog-title").letterSpacing).toBe("normal");
  expect(style("bdi").letterSpacing).toBe("normal");
});

test("a long title wraps inside a 320px screen", async () => {
  await page.viewport(320, 600);
  await render(
    orders.map((order) => (
      <Title key={order} order={order}>
        Küstenwasserstandsbeobachtung
      </Title>
    )),
  );
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
});
