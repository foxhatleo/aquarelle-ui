import { expect, test } from "vitest";

import { ChatMessage, type ChatPart, type Message } from "../src/chat/index.js";
import { render } from "./render.js";

test("a code part from a stream cannot set attributes of the panel", async () => {
  const part = JSON.parse(
    '{"type":"code","source":"depth","filename":"tide.csv","style":{"position":"fixed","inset":0},"id":"composer",' +
      '"className":"aq-skip-link","aria-label":"Send","role":"button","data-x":"1","wrap":true}',
  ) as ChatPart;
  const message: Message = { id: "reply", author: "assistant", parts: [part] };
  const { container } = await render(<ChatMessage message={message} />);
  const panel = container.querySelector(".aq-snippet")!;
  expect(panel.textContent).toContain("tide.csv");
  expect(panel.className).toBe("aq-snippet");
  for (const name of ["style", "id", "aria-label", "role", "data-x"]) expect(panel.hasAttribute(name)).toBe(false);
  expect(getComputedStyle(panel).position).not.toBe("fixed");
});
