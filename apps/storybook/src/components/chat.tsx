import { Chat, useChatSession, type ChatActions, type ChatStream } from "@aquarelle-ui/react/chat";
import { useRef, useState } from "react";

import { useAttachments } from "../catalog/attachments";

export const defaults = {
  suggestions: ["Compare stations", "Compare depths", "Wait for details"],
  defaultMessages: [
    { id: "one", author: "assistant", parts: [{ type: "text", text: "The deepest station is South Pier." }] },
  ],
} as const;
const stream: ChatStream = async function* ({ signal, prompt }) {
  if (prompt === "Wait for details") {
    yield "Checking the report…";
    if (!signal.aborted)
      await new Promise<void>((resolve) => signal.addEventListener("abort", () => resolve(), { once: true }));
    return;
  }
  yield "South Pier is ";
  if (!signal.aborted) yield "12 cm deeper than North Jetty.";
};
type Options = Omit<
  Parameters<typeof Chat>[0],
  "stream" | "draft" | "attachments" | "onError" | "generateId" | keyof ChatActions
> &
  Partial<ChatActions>;
export function Example({
  defaultMessages,
  session,
  onSend,
  onStop,
  onRetry,
  onRegenerate,
  onEdit,
  onRestore,
  onToolDecision,
  ...props
}: Options = defaults) {
  const failed = useRef(false);
  const [snapshot, setSnapshot] = useState(session);
  const actions = useChatSession(
    async function* (request) {
      if (request.prompt === "Compare depths" && !failed.current) {
        failed.current = true;
        throw Error("Offline");
      }
      failed.current = false;
      yield* stream(request);
    },
    session?.messages ?? defaultMessages,
    // This failure is part of the demonstration. An application reports it here.
    { onError: () => {} },
  );
  return (
    <Chat
      {...props}
      {...useAttachments(props)}
      session={snapshot ?? actions.session}
      onSend={(...args) => {
        const [text] = args;
        setSnapshot(undefined);
        onSend?.(...args);
        const completion = actions.onSend(...args);
        // Simulate a server that acknowledges this prompt before the reply finishes.
        return text === "Wait for details" ? true : completion;
      }}
      onStop={() => {
        setSnapshot(undefined);
        onStop?.();
        actions.onStop();
      }}
      onRetry={() => {
        setSnapshot(undefined);
        onRetry?.();
        actions.onRetry();
      }}
      onRegenerate={(...args) => {
        setSnapshot(undefined);
        onRegenerate?.(...args);
        actions.onRegenerate(...args);
      }}
      onEdit={(...args) => {
        setSnapshot(undefined);
        onEdit?.(...args);
        actions.onEdit(...args);
      }}
      onToolDecision={(...args) => {
        setSnapshot(undefined);
        onToolDecision?.(...args);
        actions.onToolDecision(...args);
      }}
      onRestore={
        actions.onRestore &&
        (() => {
          onRestore?.();
          actions.onRestore?.();
        })
      }
    />
  );
}
