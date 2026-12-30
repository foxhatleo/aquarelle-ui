import { Stack, Switch } from "@aquarelle-ui/react";
import { Chat, useChatSession, type StreamRequest } from "@aquarelle-ui/react/chat";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect } from "storybook/test";

import { drop } from "../catalog/file-interactions";
import { awaitReply, conversation, stopConversation, retryConversation } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./chat";
import { Example as ApprovalExample } from "./chat-approval";
import { Example as AttachmentsExample } from "./chat-attachments";
import { Example as EditExample } from "./chat-edit";
import { Example as RegenerateExample } from "./chat-regenerate";
export default {
  title: "Components/Conversation/Chat",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "Chat",
      Example,
      description: "Pair a conversation history with a message composer and streaming responses.",
      guidance:
        'Use `stream` with `defaultMessages` for local history. For external state, supply a session and send, stop and retry handlers together. Use `controls` for model and effort pickers, and `settings` for their display-safe values. Retry uses the original settings. Pass files the reader has added as `attachments`, and take dropped ones with `onAttach`. Use `layout="fill"` for a chat that takes the height of its container. Key the chat by conversation. Text is shown as it was written. For the Markdown of a model, see Workflows / Formatted replies.',
      tryIt: "Choose Wait for details to try Stop, or Compare depths for a failed request that succeeds on Retry.",
      alternatives: { Transcript: "readers cannot answer", Composer: "the history is somewhere else on the page" },
      related: ["Composer", "Transcript", "ChatMessage"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("Chat", Example, defaults, ["onDraftChange"]) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: conversation };

export const Stop = { ...Playground, play: stopConversation };

export const Recovery = { ...Playground, play: retryConversation };

async function* consider({ signal }: StreamRequest) {
  await new Promise((resolve) => setTimeout(resolve, 4000));
  signal.throwIfAborted();
  yield "South Pier is 12 cm deeper than North Jetty.";
}
/** A model that thinks for a while before its first words. */
export const FirstToken = {
  render: () => <Chat stream={consider} defaultDraft="Compare stations" />,
  play: awaitReply,
} satisfies StoryObj;

/** `layout="fill"` takes the height of its container, here the window without the padding of this page. */
export const FullPage = {
  render: () => (
    <div style={{ blockSize: "calc(100dvh - 2 * var(--catalog-gutter))" }}>
      <Example {...defaults} layout="fill" />
    </div>
  ),
} satisfies StoryObj;

/**
 * The application stores files, and offers a picker. `onAttach` receives those that people drop on the chat or paste into
 * the field. The composer lists the files, and they are sent with the text or without any.
 */
export const Attachments = {
  render: () => <AttachmentsExample />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    const sketch = new File(["shore"], "shore.txt", { type: "text/plain" });
    await userEvent.upload(canvasElement.querySelector<HTMLInputElement>("input[type=file]")!, sketch);
    drop(
      canvas.getByRole("region", { name: "Conversation" }),
      new File(["%PDF"], "report.pdf", { type: "application/pdf" }),
      new File(["station,depth"], "survey.csv", { type: "text/csv" }),
    );
    await expect(await canvas.findByText("survey.csv")).toBeVisible();
    await expect(canvas.getByText("File type not accepted: report.pdf")).toBeVisible();
    await expect(canvas.getByLabelText("Message")).toHaveFocus();
    await userEvent.click(canvas.getByRole("button", { name: "Remove tide-log.csv" }));
    await expect(canvas.getByLabelText("Message")).toHaveFocus();
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(await canvas.findByText("Received shore.txt and survey.csv.")).toBeVisible();
    await expect(canvas.queryByRole("list", { name: "Attached files" })).not.toBeInTheDocument();
    await expect(canvas.getByRole("link", { name: "shore.txt" })).toHaveAttribute("download", "shore.txt");
  },
} satisfies StoryObj;

/** The old reply stays until the new one has something to show. `setMessages` starts another conversation. */
export const Regenerate = {
  render: () => <RegenerateExample />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Regenerate" }));
    await expect(canvas.getByText("The deepest station is South Pier.")).toBeVisible();
    await expect(await canvas.findByText(/^South Pier, at 28 cm/)).toBeVisible();
    await expect(canvas.queryByText("The deepest station is South Pier.")).not.toBeInTheDocument();
    await expect(canvas.getByLabelText("Message")).toHaveFocus();
  },
} satisfies StoryObj;

/** An edit replaces the messages after its question. They can return until the new question has an answer. */
export const Edit = {
  render: () => <EditExample />,
  play: async ({ canvas, userEvent }) => {
    const offline = canvas.getByLabelText("Simulate connection loss");
    await userEvent.click(offline);
    await userEvent.click(canvas.getAllByRole("button", { name: "Edit question" })[0]!);
    const field = canvas.getByLabelText("Edit question");
    await expect(field).toHaveFocus();
    await userEvent.clear(field);
    await userEvent.type(field, "Which station is shallowest?");
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(canvas.getByText("Which station is shallowest?")).toBeVisible();
    await expect(canvas.queryByText(/^North Jetty/)).not.toBeInTheDocument();
    await userEvent.click(await canvas.findByRole("button", { name: "Restore previous version" }));
    await expect(canvas.getByText(/^North Jetty/)).toBeVisible();
    await userEvent.click(offline);
  },
} satisfies StoryObj;

/** The reply goes on once each tool has an answer. The application runs what was approved, and reports back. */
export const Approval = {
  render: () => <ApprovalExample />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Approve Delete samples of North Jetty" }));
    await expect(canvas.getByRole("group", { name: "Delete samples of North Jetty Approved" })).toHaveFocus();
    await userEvent.click(canvas.getByRole("button", { name: "Deny Delete samples of South Pier" }));
    await expect(await canvas.findByText("Done. 1 of 2 stations are clean.")).toBeVisible();
    await expect(canvas.getByRole("group", { name: "Delete samples of North Jetty Completed" })).toBeVisible();
    await expect(canvas.getByRole("group", { name: "Delete samples of South Pier Denied" })).toBeVisible();
  },
} satisfies StoryObj;

function ConnectionExample() {
  const [offline, setOffline] = useState(false);
  const actions = useChatSession(
    (request) => {
      if (offline) throw Error("Offline");
      return lookup(request);
    },
    [],
    { onError: () => {} },
  );
  return (
    <Stack>
      <Switch
        label="Simulate connection loss"
        description="Try switching offline during a reply. Reconnect to retry."
        checked={offline}
        onChange={(event) => {
          setOffline(event.currentTarget.checked);
          if (event.currentTarget.checked) actions.onStop();
        }}
      />
      <Chat {...actions} defaultDraft="Compare stations" labels={{ failed: explain }} />
    </Stack>
  );
}

function explain(error: unknown) {
  return error instanceof Error && error.message === "Offline"
    ? "Offline. Reconnect to retry."
    : "Reply failed. Try again.";
}
async function* lookup({ signal }: StreamRequest) {
  yield "Checking the station log…";
  await new Promise((resolve) => setTimeout(resolve, 3000));
  signal.throwIfAborted();
  yield " South Pier is 12 cm deeper than North Jetty.";
}

export const ConnectionLoss = { render: () => <ConnectionExample /> } satisfies StoryObj;
