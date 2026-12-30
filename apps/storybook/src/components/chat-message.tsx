import { ChatMessage } from "@aquarelle-ui/react/chat";

export const defaults = {
  showAuthor: true,
  labels: { assistant: "Field assistant" },
  message: { id: "one", author: "assistant", parts: [{ type: "text", text: "The deepest station is South Pier." }] },
} as const;
export function Example(props: Partial<Parameters<typeof ChatMessage>[0]> = {}) {
  return <ChatMessage {...defaults} {...props} />;
}
