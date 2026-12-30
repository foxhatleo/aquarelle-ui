import type { ChatAttachment, ComposerProps } from "@aquarelle-ui/react/chat";
import { useState } from "react";

import { toAttachment } from "../components/chat-attachments";

type Own = Pick<ComposerProps, "attachments" | "defaultAttachments" | "onAttachmentsChange" | "onAttach">;
/** Let a playground list the files that people drop on it, as an application would. */
export function useAttachments({ attachments, defaultAttachments, onAttachmentsChange, onAttach }: Own) {
  const [files, setFiles] = useState<readonly ChatAttachment[]>(attachments ?? defaultAttachments ?? []);
  return {
    attachments: files,
    // The files to start with are in the list above, which has one owner.
    defaultAttachments: undefined as never,
    onAttachmentsChange: (next: readonly ChatAttachment[]) => {
      setFiles(next);
      onAttachmentsChange?.(next);
    },
    onAttach: (added: File[]) => {
      setFiles((before) => [...before, ...added.map(toAttachment)]);
      onAttach?.(added);
    },
  };
}
