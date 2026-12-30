import { memo, type ReactNode } from "react";

import { useCopy } from "../code/copy.js";
import { ArrowClockwiseBold, CheckBold, CopyBold, PencilSimpleBold } from "../icons/phosphor.js";
import { ActionIcon } from "../state/actions.js";
import type { Wording } from "./labels.js";
import { textAndCode } from "./parts.js";
import type { Message } from "./session.js";

interface ActionProps {
  /** Names the button and shows as its tooltip. */
  label: string;
  className?: string;
  onClick: () => void;
  children: ReactNode;
}
/** A quiet button in line with the words of a message. */
function Action({ label, className = "", onClick, children }: ActionProps) {
  return (
    <ActionIcon
      className={"aq-flush " + className}
      size="xs"
      variant="subtle"
      color="neutral"
      aria-label={label}
      title={label}
      onClick={onClick}
    >
      {children}
    </ActionIcon>
  );
}

/** Opens a question for editing. It stands beside the message, so that using it renders no message again. */
export function EditButton({ label, onClick }: Pick<ActionProps, "label" | "onClick">) {
  return (
    <Action className="aq-edit-button" label={label} onClick={onClick}>
      <PencilSimpleBold size={16} />
    </Action>
  );
}

interface ReplyActionsProps extends Pick<Wording, "copy" | "copied" | "copyFailed" | "regenerate"> {
  message: Message;
  onRegenerate?: ((messageId: string) => void) | undefined;
}
/** What a reader can do with a reply. It stands beside the message as well. */
export const ReplyActions = memo(function ReplyActions({
  message,
  onRegenerate,
  copy,
  copied,
  copyFailed,
  regenerate,
}: ReplyActionsProps) {
  const text = textAndCode(message.parts);
  const { copy: write, copied: done } = useCopy(text);
  const failed = done === false;
  if (!text && !onRegenerate) return null;
  return (
    <div className="aq-reply-actions">
      {text && (
        // The name stays the same, because the words beside it announce the result.
        <Action label={copy} onClick={() => void write()}>
          {done ? <CheckBold size={16} /> : <CopyBold size={16} />}
        </Action>
      )}
      {onRegenerate && (
        <Action label={regenerate} onClick={() => onRegenerate(message.id)}>
          <ArrowClockwiseBold size={16} />
        </Action>
      )}
      {text && (
        // Not a status, because the composer has the one that tells how the conversation goes.
        <span aria-live="polite" data-failed={failed || undefined}>
          {failed ? copyFailed : done && copied}
        </span>
      )}
    </div>
  );
});
