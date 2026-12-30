import { Button, Stack } from "@aquarelle-ui/react";
import { Chat, useChatSession, type ChatStream, type Message } from "@aquarelle-ui/react/chat";
import { useRef } from "react";

const yesterday: Message[] = [
  { id: "question", author: "user", parts: [{ type: "text", text: "Which station is deepest?" }] },
  { id: "answer", author: "assistant", parts: [{ type: "text", text: "The deepest station is South Pier." }] },
];
const answers = [
  "South Pier, at 28 cm. North Jetty is at 16 cm.",
  "South Pier is the deepest station. It is 12 cm deeper than North Jetty.",
];

export function Example() {
  const next = useRef(0);
  const stream: ChatStream = async function* () {
    await new Promise((resolve) => setTimeout(resolve, 300));
    yield answers[next.current++ % answers.length]!;
  };
  const { setMessages, ...actions } = useChatSession(stream, yesterday);
  return (
    <Stack align="flex-start">
      <Button variant="default" size="xs" onClick={() => setMessages([])}>
        New conversation
      </Button>
      <Chat {...actions} />
    </Stack>
  );
}
