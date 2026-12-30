import { Textarea } from "@mantine/core";
import { useId, useState } from "react";

import { Button } from "../state/actions.js";
import type { ComposerProps } from "./composer.js";
import { File } from "./file.js";
import { useSendKey } from "./keys.js";
import type { Wording } from "./labels.js";
import { submitted } from "./parts.js";
import type { Message } from "./session.js";

interface EditorProps {
  message: Message;
  /** Whether messages follow the question, which an edit replaces. */
  replaces: boolean;
  submitKey: ComposerProps["submitKey"];
  labels: Wording;
  /** Left out while something else runs. The text stays. */
  onSend: ((text: string) => void) | undefined;
  onCancel: () => void;
}
/** The field that takes the place of a question. */
export function Editor({ message, replaces, submitKey, labels, onSend, onCancel }: EditorProps) {
  const [text, setText] = useState(() => submitted(message.id, message.parts).prompt);
  const note = useId();
  const files = message.parts.filter((part) => part.type === "file");
  const canSend = onSend !== undefined && (text.trim() !== "" || files.length > 0);
  const send = () => {
    if (canSend) onSend(text);
  };
  return (
    <div className="aq-prompt aq-edit">
      <Textarea
        aria-label={labels.edit}
        // Mantine describes a field only with its own text, so name the note that stands beside the buttons.
        attributes={{ input: { "aria-describedby": replaces ? note : undefined } }}
        placeholder={labels.placeholder || labels.prompt}
        value={text}
        onChange={(event) => setText(event.currentTarget.value)}
        autosize
        minRows={1}
        maxRows={8}
        variant="unstyled"
        {...useSendKey(submitKey, send)}
      />
      {files.map((file, i) => (
        <File key={i} part={file} newTab={labels.newTab} />
      ))}
      <div className="aq-chat-row">
        {replaces && <p id={note}>{labels.editReplaces}</p>}
        <div className="aq-chat-row" style={{ marginInlineStart: "auto" }}>
          <Button variant="default" size="xs" onClick={onCancel}>
            {labels.cancel}
          </Button>
          <Button size="xs" aria-disabled={!canSend} {...(canSend ? {} : { "data-disabled": true })} onClick={send}>
            {labels.send}
          </Button>
        </div>
      </div>
    </div>
  );
}
