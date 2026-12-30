import { useState } from "react";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import { Chat, type ChatStream } from "../src/chat/index.js";
import { render } from "./render.js";

test("the partial reply stays on screen through offline retries and changed settings", async () => {
  let online = true;
  const stream: ChatStream = async function* ({ settings }) {
    if (!online) throw new Error("offline");
    yield `Reply with ${String(settings?.effort)} effort`;
    if (settings?.effort === "High") throw new Error("offline");
  };
  function Conversation() {
    const [effort, setEffort] = useState("High");
    return (
      <Chat
        stream={stream}
        onError={() => {}}
        settings={{ effort }}
        controls={<button onClick={() => setEffort("Low")}>Use low effort</button>}
      />
    );
  }
  await render(<Conversation />);
  const replies = page.getByRole("article", { name: "Assistant" });
  await userEvent.fill(page.getByRole("textbox"), "Compare stations");
  await userEvent.keyboard("{Enter}");
  await expect.element(replies).toHaveTextContent("Reply with High effortReply interrupted");
  online = false;
  for (let attempt = 0; attempt < 2; attempt++) {
    await userEvent.click(page.getByRole("button", { name: "Retry" }));
    await expect.element(page.getByText("Reply failed. Try again.").first()).toBeVisible();
    await expect.element(replies).toHaveTextContent("Reply with High effortReply interrupted");
  }
  online = true;
  await userEvent.click(page.getByRole("button", { name: "Use low effort" }));
  await userEvent.fill(page.getByRole("textbox"), "Compare stations");
  await userEvent.click(page.getByRole("button", { name: "Send" }));
  await expect.element(replies.nth(1)).toHaveTextContent("Reply with Low effort");
  await expect.element(replies.first()).toHaveTextContent("Reply with High effortReply interrupted");
});
