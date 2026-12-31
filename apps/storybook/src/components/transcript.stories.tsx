import { Button, Group, Stack } from "@aquarelle-ui/react";
import { Transcript, type Message } from "@aquarelle-ui/react/chat";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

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
        "Give each message a stable ID. Assistive technology hears the name of each speaker. Set `showAuthor` to show it as well. Use `renderMeta` for per-turn details. Pass the `status` of the session to show progress, and `onRetry` to offer Retry after a failure. Readers can copy each reply. Pass `onRegenerate` to offer another one, `onEdit` to let readers change a question, and `onToolDecision` to let them approve a waiting tool. Scrolling up pauses automatic following until you return to the end or send a question. Set `followPaused` while a preview below an action changes size.",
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

const readings = Array.from({ length: 12 }, (_, i) => `South Pier measured ${16 + i} cm at ${i + 8}:00.`);
const history = readings.map((text, i): Message => ({
  author: "assistant",
  id: String(i),
  parts: [{ type: "text", text }],
}));
const report = [...history, { ...defaults.messages[1], id: "report" }];

function PreviewDecision() {
  const [paused, pause] = useState(true);
  const [expanded, expand] = useState(false);
  return (
    <Transcript
      messages={report}
      followPaused={paused}
      renderPart={(_, message) =>
        message.id === "report" ? (
          <Stack>
            <Group>
              <Button variant="default" onClick={() => expand(!expanded)} aria-expanded={expanded}>
                {expanded ? "Hide preview" : "Show preview"}
              </Button>
              <Button onClick={() => pause(!paused)}>{paused ? "Finish review" : "Review again"}</Button>
            </Group>
            {/* Leave room for the jump button when the list appears below the summary. */}
            <p dir="auto" style={{ marginBlock: 0, paddingBlockEnd: "var(--aq-control-lg)" }}>
              12 readings ready for review.
            </p>
            {expanded && (
              <ol dir="auto">
                {readings.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ol>
            )}
          </Stack>
        ) : undefined
      }
    />
  );
}

/** Toggle the preview while reviewing, then finish with the preview open to follow its last row. */
export const Decision = { render: () => <PreviewDecision /> } satisfies StoryObj;
