import { expect, test } from "vitest";

import { Title } from "../src/index.js";
import { render } from "./render.js";

// Story and consumer builds may rewrite selector lists. This reads the stylesheet as it is published.
test.each(["zh-Hans", "ja", "ko"])("a %s title gets its own line height and spacing", async (lang) => {
  const { container } = await render(
    <div style={{ letterSpacing: "1px" }}>
      <Title>Harbour</Title>
      <Title lang={lang}>北桟橋観測所</Title>
    </div>,
  );
  const [latin, local] = Array.from(container.querySelectorAll("h1"), (title) => getComputedStyle(title));
  const leading = (style: CSSStyleDeclaration) => parseFloat(style.lineHeight) / parseFloat(style.fontSize);
  const body = Number(getComputedStyle(document.documentElement).getPropertyValue("--aq-leading-body"));
  expect(leading(local!)).toBeCloseTo(body, 1);
  expect(leading(latin!)).toBeLessThan(body);
  expect(local!.letterSpacing).toBe("normal");
  expect(local!.getPropertyValue("font-synthesis-style")).toBe("none");
});
