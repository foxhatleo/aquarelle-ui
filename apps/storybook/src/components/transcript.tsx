import { Transcript } from "@aquarelle-ui/react/chat";

export const defaults = {
  messages: [
    { id: "start", author: "user", parts: [{ type: "text", text: "Which station is deepest?" }] },
    { id: "one", author: "assistant", parts: [{ type: "text", text: "The deepest station is South Pier." }] },
  ],
} as const;
export function Example(props: Partial<Parameters<typeof Transcript>[0]> = {}) {
  return <Transcript {...defaults} {...props} />;
}
