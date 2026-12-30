import type { Meta, StoryObj } from "@storybook/react-vite";

import { story } from "../catalog/playground";
import { Example, defaults } from "./transcript";

export default {
  title: "Components/Conversation/Transcript",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Transcript",
      Example,
      description: "Read messages in chronological order without a composer.",
      guidance:
        "Give each message a stable ID. Assistive technology hears the name of each speaker. Set `showAuthor` to show it as well. Use `renderMeta` for per-turn details. Pass the `status` of the session to show progress, and `onRetry` to offer Retry after a failure. Readers can copy each reply. Pass `onRegenerate` to offer another one, `onEdit` to let readers change a question, and `onToolDecision` to let them approve a waiting tool. Scrolling up pauses automatic following until you return to the end or send a question.",
      alternatives: { Chat: "readers can also write", ChatMessage: "you lay out the messages yourself" },
      related: ["ChatMessage", "Chat", "Composer"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Transcript", Example, defaults, ["onRetry"]) } satisfies StoryObj;
export const Failed = {
  ...Playground,
  args: { ...Playground.args, status: "failed", messages: defaults.messages.slice(0, 1) },
};
/** Every paragraph takes its own direction, whatever the direction of the page. */
export const MixedDirection = {
  ...Playground,
  args: {
    ...Playground.args,
    messages: [
      { id: "start", author: "user", parts: [{ type: "text", text: "איזו תחנה היא העמוקה ביותר?" }] },
      {
        id: "one",
        author: "assistant",
        parts: [
          {
            type: "text",
            text: "התחנה העמוקה ביותר היא South Pier. היא עמוקה ב־12 ס״מ מהתחנה בצפון, והמרחק ביניהן קצר מאוד לאורך החוף, ולכן אפשר להשוות אותן באותו יום.\n\nSouth Pier is the deepest station. It is 12 cm deeper than North Jetty, and the two are close enough to compare on the same day.",
          },
        ],
      },
    ],
  },
};
