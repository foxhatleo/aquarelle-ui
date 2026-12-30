import type { Meta, StoryObj } from "@storybook/react-vite";

import { compose, stopRequest } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./composer";
export default {
  title: "Components/Conversation/Composer",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Composer",
      Example,
      description: "Collect a message or choose a suggested prompt.",
      guidance:
        "Enter sends and Shift+Enter inserts a line break. On a touch screen Enter inserts the line break and the button sends. Set `submitKey` to use one behavior everywhere. Place model, effort and customization inputs in `controls`. Pass their values as `settings` for a snapshot on send. Publish a sending status to start the next draft. Resolve `onSend` with true for success or false for recovery.",
      alternatives: {
        Chat: "the message box and its history belong together",
        Textarea: "the text is one field of a form",
      },
      related: ["Chat", "Transcript", "Textarea"],
    },
  },
} satisfies Meta;
export const Playground = {
  ...story("Composer", Example, defaults, ["onDraftChange", "onSend", "onStop", "onRetry"]),
} satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: compose };
export const Unacknowledged = {
  ...Playground,
  args: { ...Playground.args, defaultDraft: "Compare stations", onSend: () => new Promise<boolean>(() => {}) },
  play: stopRequest,
};
export const Streaming = { ...Playground, args: { ...Playground.args, status: "streaming" } };
export const Failed = { ...Playground, args: { ...Playground.args, status: "failed" } };
/** For long messages. Enter adds a line, and Command or Control with Enter sends. */
export const LongMessages = { ...Playground, args: { ...Playground.args, submitKey: "mod+enter" } };
