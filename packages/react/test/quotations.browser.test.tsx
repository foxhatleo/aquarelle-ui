import { expect, onTestFinished, test } from "vitest";
import { commands, page, server, userEvent } from "vitest/browser";

import { Avatar, AvatarGroup, Blockquote } from "../src/index.js";
import { SplitView } from "../src/workspace/index.js";
import { measure, one, token } from "./contrast.js";
import { render } from "./render.js";

import "../../prose/src/styles.css";
import "../src/workspace/styles.css";

const text = "The shore had shifted since the last visit.";
const look = (element: Element) => {
  const { fontFamily, fontStyle, fontWeight, fontSize, lineHeight, backgroundColor, color, paddingBlock, opacity } =
    getComputedStyle(element);
  return { fontFamily, fontStyle, fontWeight, fontSize, lineHeight, backgroundColor, color, paddingBlock, opacity };
};

test.each(["light", "dark"] as const)(
  "a quotation looks the same alone and in an article in %s",
  async (appearance) => {
    const { container } = await render(
      <div style={{ fontSize: "var(--aq-reading-size)" }}>
        <Blockquote cite="Field log, 21 June">{text}</Blockquote>
        <article className="aq-prose">
          <blockquote>
            {text} <cite>Field log, 21 June</cite>
          </blockquote>
        </article>
      </div>,
      { appearance },
    );
    const [own, written] = container.querySelectorAll("blockquote");
    expect(look(own!)).toEqual(look(written!));
    expect(look(own!).backgroundColor).toBe("rgba(0, 0, 0, 0)");
    expect(look(own!.querySelector("cite")!)).toEqual(look(written!.querySelector("cite")!));
    expect(look(own!.querySelector("cite")!).fontStyle).toBe("normal");
    expect(measure(own!.querySelector("cite")!).rest).toBeGreaterThanOrEqual(4.5);
  },
);

test.each(["ltr", "rtl"])("the mark of a quotation stays clear of its words in %s", async (direction) => {
  const { container } = await render(
    <div dir={direction} style={{ paddingBlock: 60, paddingInline: 60 }}>
      <Blockquote icon="!" cite="Field log">
        <span data-testid="words">{text}</span>
      </Blockquote>
    </div>,
  );
  const mark = container.querySelector(".mantine-Blockquote-icon")!.getBoundingClientRect();
  const words = one("words").getBoundingClientRect();
  expect(mark.right <= words.left || mark.left >= words.right || mark.bottom <= words.top).toBe(true);
});

const split = (
  <SplitView label="List width" primary="Stations">
    Readings
  </SplitView>
);
const divider = () => page.getByRole("separator", { name: "List width" }).element();
const edge = (box: "::before" | "::after") => {
  const { borderInlineStartColor, borderInlineStartWidth, borderInlineStartStyle } = getComputedStyle(divider(), box);
  return { color: borderInlineStartColor, width: borderInlineStartWidth, style: borderInlineStartStyle };
};
test("a split view has one quiet line that thickens on hover or keyboard focus", async () => {
  await page.viewport(1000, 700);
  await render(split);
  expect(edge("::after")).toEqual({ color: token("--aq-border"), width: "1px", style: "solid" });
  expect(getComputedStyle(divider(), "::before").content).toBe("none");
  expect(document.querySelector(".aq-split button")).toBeNull();
  await userEvent.hover(divider());
  expect(edge("::after")).toEqual({ color: token("--aq-accent"), width: "2px", style: "solid" });
  await commands.parkPointer();
  expect(edge("::after").color).toBe(token("--aq-border"));
  await userEvent.keyboard("{Tab}");
  expect(document.activeElement).toBe(divider());
  expect(edge("::after")).toEqual({ color: token("--aq-accent"), width: "2px", style: "solid" });
});
test.skipIf(server.browser === "webkit")("the line of a split view still shows in forced colors", async () => {
  onTestFinished(() => commands.forcedColors("none"));
  await commands.forcedColors("active");
  await page.viewport(1000, 700);
  await render(split);
  const { width, style, color } = edge("::after");
  expect([width, style]).toEqual(["1px", "solid"]);
  expect(color).not.toBe(getComputedStyle(document.body).backgroundColor);
});

test.each(["ltr", "rtl"])("people in a group keep both initials readable in %s", async (direction) => {
  const names = ["MO", "JB", "AL", "WL"];
  const { container } = await render(
    <div dir={direction}>
      <AvatarGroup>
        {names.map((name) => (
          <Avatar key={name} alt={name}>
            {name}
          </Avatar>
        ))}
      </AvatarGroup>
    </div>,
  );
  const boxes = [...container.querySelectorAll(".mantine-Avatar-root")].map((avatar) => avatar.getBoundingClientRect());
  const words = [...container.querySelectorAll(".mantine-Avatar-placeholder")].map((placeholder) => {
    const range = document.createRange();
    range.selectNodeContents(placeholder);
    return range.getBoundingClientRect();
  });
  const covered = words
    .slice(0, -1)
    .map((word, i) => (direction === "ltr" ? word.right - boxes[i + 1]!.left : boxes[i + 1]!.right - word.left));
  expect(Math.max(...covered)).toBeLessThanOrEqual(2);
  expect(boxes[0]!.right > boxes[1]!.left && boxes[0]!.left < boxes[1]!.right).toBe(true);
});
