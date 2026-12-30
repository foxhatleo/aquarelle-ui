import { ActionIcon } from "@aquarelle-ui/react";
import { Chat, type ChatAttachment, type ChatStream } from "@aquarelle-ui/react/chat";
import { PlusIcon } from "@phosphor-icons/react";
import { useRef, useState } from "react";

const stream: ChatStream = async function* ({ attachments = [] }) {
  yield `Received ${attachments.map(({ name }) => name).join(" and ") || "no files"}.`;
};
// The same kinds of files, however they arrive.
const accept = ".csv,.txt,image/*";
/** An application uploads each file here and uses the ID and address that it gets back. */
export const toAttachment = (file: File): ChatAttachment => ({
  type: "file",
  id: crypto.randomUUID(),
  name: file.name,
  mediaType: file.type,
  href: URL.createObjectURL(file),
});
const first: ChatAttachment = { type: "file", id: "tide-log", name: "tide-log.csv", mediaType: "text/csv" };

function Picker({ onPick }: { onPick: (files: File[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <ActionIcon
        aria-label="Attach files"
        title="Attach files"
        variant="subtle"
        color="neutral"
        size="xs"
        onClick={() => input.current?.click()}
      >
        <PlusIcon weight="bold" />
      </ActionIcon>
      <input
        ref={input}
        type="file"
        accept={accept}
        multiple
        hidden
        onChange={({ currentTarget }) => {
          const picked = Array.from(currentTarget.files ?? []);
          currentTarget.value = "";
          onPick(picked);
        }}
      />
    </>
  );
}

export function Example() {
  const [files, setFiles] = useState<readonly ChatAttachment[]>([first]);
  const add = (added: File[]) => setFiles((before) => [...before, ...added.map(toAttachment)]);
  return (
    <Chat
      stream={stream}
      attachments={files}
      onAttachmentsChange={setFiles}
      onAttach={add}
      accept={accept}
      controls={<Picker onPick={add} />}
    />
  );
}
