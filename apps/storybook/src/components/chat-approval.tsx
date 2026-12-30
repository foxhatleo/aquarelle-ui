import { Chat, type ChatPart, type ChatStream, type Message } from "@aquarelle-ui/react/chat";

const remove = (station: string, samples: number): ChatPart => ({
  type: "tool",
  id: `remove-${station}`,
  name: `Delete samples of ${station}`,
  status: "awaiting",
  // An application takes this ID from its server and runs the action once for it.
  approvalId: `delete-${station}-july`,
  input: { station, month: "2026-07", samples },
});
const waiting: Message[] = [
  { id: "ask", author: "user", parts: [{ type: "text", text: "Remove the July duplicates." }] },
  {
    id: "waiting",
    author: "assistant",
    parts: [
      { type: "text", text: "Two stations have samples that were entered twice. Shall I delete the second copies?" },
      remove("North Jetty", 6),
      remove("South Pier", 4),
    ],
  },
];

const stream: ChatStream = async function* ({ approvals }) {
  await new Promise((resolve) => setTimeout(resolve, 300));
  if (!approvals) {
    yield "Nothing was deleted. What would you like to know?";
    return;
  }
  const approved = approvals.filter((approval) => approval.approved);
  for (const { id, name } of approved) {
    await new Promise((resolve) => setTimeout(resolve, 300));
    yield { type: "tool", id, name, status: "success" };
  }
  yield approved.length ? `Done. ${approved.length} of 2 stations are clean.` : "Nothing was deleted.";
};

export function Example() {
  return <Chat stream={stream} defaultMessages={waiting} />;
}
