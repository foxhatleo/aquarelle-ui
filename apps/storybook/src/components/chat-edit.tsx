import { Checkbox, Stack } from "@aquarelle-ui/react";
import { Chat, type ChatStream, type Message } from "@aquarelle-ui/react/chat";
import { useRef, useState } from "react";

const yesterday: Message[] = [
  {
    id: "depths",
    author: "user",
    parts: [
      { type: "text", text: "Which station is deepest?" },
      { type: "file", id: "log", name: "tide-log.csv" },
    ],
  },
  { id: "deepest", author: "assistant", parts: [{ type: "text", text: "The deepest station is South Pier." }] },
  { id: "warmest", author: "user", parts: [{ type: "text", text: "And which one is warmest?" }] },
  { id: "warm", author: "assistant", parts: [{ type: "text", text: "North Jetty, at 18.4 °C in July." }] },
];

export function Example() {
  const [offline, setOffline] = useState(false);
  const connection = useRef(true);
  const stream: ChatStream = async function* ({ prompt }) {
    await new Promise((resolve) => setTimeout(resolve, 600));
    if (!connection.current) throw new Error("Offline");
    yield /shallow/i.test(prompt) ? "Heron Point is the shallowest station, at 4 cm." : "South Pier, at 28 cm.";
  };
  return (
    <Stack>
      <Checkbox
        label="Simulate connection loss"
        checked={offline}
        onChange={({ currentTarget }) => {
          connection.current = !currentTarget.checked;
          setOffline(currentTarget.checked);
        }}
      />
      <Chat stream={stream} defaultMessages={yesterday} onError={() => {}} />
    </Stack>
  );
}
