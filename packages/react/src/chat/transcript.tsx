"use client";
import { useState } from "react";
import { flushSync } from "react-dom";

import { Button } from "../state/actions.js";
import { rootProps, splitAria, splitRoot, type RootProps } from "../state/root.js";
import { EditButton, ReplyActions } from "./actions.js";
import { hasPending } from "./approvals.js";
import type { ComposerProps } from "./composer.js";
import { Editor } from "./edit.js";
import { atEnd, useFollow } from "./follow.js";
import { describeStatus, useChatLabels } from "./labels.js";
import { ChatMessage, type ChatMessageProps } from "./message.js";
import type { ChatSession, ChatStatus } from "./session.js";

type ForMessages = "labels" | "showAuthor" | "renderPart" | "renderMeta" | "onToolDecision";
/** Root attributes go to the outer element, and ARIA attributes to the scrolling region in it. */
export type TranscriptProps = Pick<ChatMessageProps, ForMessages> & {
  /**
   * Hold the reading position while content below a choice changes. Readers can still scroll or jump to the
   * latest message. Following resumes on release unless the reader scrolled away.
   * @default false
   */
  followPaused?: boolean;
  /** The conversation in order. Give each message an ID of its own, and keep finished ones the same object. */
  messages: ChatSession["messages"];
  /**
   * Shows progress or the outcome after the last message, and holds back `renderMeta` for a reply that is still arriving.
   * @default "idle"
   */
  status?: ChatStatus;
  /** Why the reply failed, for a `labels.failed` function. */
  error?: unknown;
  /** Adds Retry beside a failed or stopped status. */
  onRetry?: (() => void) | undefined;
  /** Adds Regenerate below the last reply while nothing runs, if a question precedes it. */
  onRegenerate?: ((messageId: string) => void) | undefined;
  /** Adds an Edit button beside each question while nothing runs. */
  onEdit?: ((messageId: string, text: string) => void) | undefined;
  /** Adds Restore previous version after the last message while nothing runs. Pass it only while there is one. */
  onRestore?: (() => void) | undefined;
} & RootProps<HTMLDivElement>;
type HistoryProps = TranscriptProps & { submitKey?: ComposerProps["submitKey"] };

/** The question that is being edited, and where focus goes when its field opens or closes. */
function useEditing(messages: TranscriptProps["messages"], viewport: { current: HTMLElement | null }) {
  const [editing, setEditing] = useState<string>();
  // The owner can show another conversation at any time. Coming back must not open the field again.
  if (editing !== undefined && !messages.some(({ id }) => id === editing)) setEditing(undefined);
  function change(id: string | undefined, target = id) {
    flushSync(() => setEditing(id));
    const row = viewport.current?.querySelector(`[data-key="${CSS.escape(target ?? "")}"]`);
    return row?.querySelector<HTMLElement>("textarea, .aq-edit-button");
  }
  return {
    editing,
    open(id: string) {
      const field = change(id) as HTMLTextAreaElement | undefined;
      field?.focus();
      field?.setSelectionRange(field.value.length, field.value.length);
    },
    cancel: () => change(undefined, editing)?.focus(),
    close() {
      // The field is about to leave. Chat takes focus from here.
      viewport.current?.focus({ preventScroll: true });
      change(undefined);
    },
  };
}

export function Transcript(props: TranscriptProps) {
  return <History {...props} />;
}
/** The transcript with the key that sends an edit, which Chat has from its composer. */
export function History(props: HistoryProps) {
  const [root, rest] = splitRoot<HTMLDivElement, HistoryProps>(props);
  const [aria, attributes] = splitAria(root);
  const { messages, status = "idle", labels: own, submitKey } = rest;
  const labels = useChatLabels(own);
  const { error, onRetry, onRegenerate, onEdit, onRestore, onToolDecision, showAuthor, renderPart, renderMeta } = rest;
  const { viewport, content, away, more, leave, resume, track } = useFollow(
    messages,
    status === "sending",
    rest.followPaused,
  );
  const { editing, open, cancel, close } = useEditing(messages, viewport);
  const newest = messages.at(-1);
  // After an approval the reply goes on, so it is unfinished before its next words arrive.
  const goesOn = status === "sending" && newest !== undefined && hasPending(newest.parts);
  const arriving = status === "streaming" || goesOn ? newest : undefined;
  const busy = status === "sending" || status === "streaming";
  const canEdit = onEdit !== undefined && !busy;
  // A greeting before the first question is not a reply, so it has no actions.
  const first = messages.findIndex(({ author }) => author === "user");
  const [question, reply] = messages.slice(-2);
  const ended = status === "idle" || status === "complete" || status === "awaiting";
  const answered = ended && question?.author === "user" ? reply : undefined;
  const settled = status === "failed" || status === "stopped";
  const canAct = !busy && editing === undefined;
  /** An action that starts a request leaves with its row. Keep focus here unless the owner took it, as Chat does. */
  function start(action: () => void) {
    const button = viewport.current?.ownerDocument.activeElement;
    action();
    if (viewport.current?.contains(button ?? null) && button === button?.ownerDocument.activeElement)
      viewport.current?.focus({ preventScroll: true });
  }
  return (
    <div
      {...rootProps("aq-history", attributes)}
      data-away={away || undefined}
      // Chat hides its composer meanwhile. A reply that started elsewhere needs its Stop button.
      data-editing={(editing !== undefined && canEdit) || undefined}
    >
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/no-noninteractive-tabindex -- Keyboard scrolling and pausing follow while reading. */}
      <section
        className="aq-transcript"
        aria-label={labels.transcript}
        {...aria}
        {...{ tabIndex: 0 }}
        ref={viewport}
        onScroll={track}
        onFocus={(e) => {
          if (!rest.followPaused && e.target !== e.currentTarget && !atEnd(e.currentTarget)) {
            leave();
            // Focusing a visible control can pause following without a scroll event to capture the row.
            track();
          }
        }}
      >
        <div>
          <div className="aq-turns" ref={content}>
            {messages.length === 0 && <p className="aq-begin">{labels.empty}</p>}
            {messages.map((message, i) => (
              <div data-key={message.id} key={message.id}>
                {message.id === editing ? (
                  <Editor
                    message={message}
                    replaces={i < messages.length - 1}
                    submitKey={submitKey}
                    labels={labels}
                    onCancel={cancel}
                    onSend={
                      canEdit
                        ? (text) => {
                            close();
                            onEdit(message.id, text);
                          }
                        : undefined
                    }
                  />
                ) : (
                  <ChatMessage
                    message={message}
                    labels={own}
                    showAuthor={showAuthor}
                    renderPart={renderPart}
                    onToolDecision={
                      status === "awaiting" && editing === undefined && i === messages.length - 1
                        ? onToolDecision
                        : undefined
                    }
                    renderMeta={message === arriving && message.author === "assistant" ? undefined : renderMeta}
                  />
                )}
                {canEdit && editing === undefined && message.author === "user" && (
                  <EditButton label={labels.edit} onClick={() => open(message.id)} />
                )}
                {first >= 0 && i > first && message.author === "assistant" && message !== arriving && (
                  <ReplyActions
                    message={message}
                    onRegenerate={
                      message === answered && onRegenerate && editing === undefined
                        ? (id) => start(() => onRegenerate(id))
                        : undefined
                    }
                    copy={labels.copy}
                    copied={labels.copied}
                    copyFailed={labels.copyFailed}
                    regenerate={labels.regenerate}
                  />
                )}
              </div>
            ))}
            {busy && (
              <p className="aq-pending">
                <bdi>{describeStatus(status, labels)}</bdi>
              </p>
            )}
            {(settled || (canAct && onRestore)) && (
              <div className="aq-outcome" data-status={settled ? status : undefined}>
                {settled && <bdi>{describeStatus(status, labels, error)}</bdi>}
                {canAct &&
                  (
                    [
                      [settled ? onRetry : undefined, labels.retry],
                      [onRestore, labels.restore],
                    ] as const
                  ).map(
                    ([action, label]) =>
                      action && (
                        <Button key={label} variant="default" size="xs" onClick={() => start(action)}>
                          {label}
                        </Button>
                      ),
                  )}
              </div>
            )}
          </div>
        </div>
      </section>
      {away && (
        <Button
          className="aq-latest"
          size="xs"
          variant="default"
          onClick={() => {
            viewport.current?.focus({ preventScroll: true });
            resume();
          }}
        >
          {/* An outcome replaces the last message as well, but it brings no more of a reply. */}
          {more && !settled ? labels.newContent : labels.latest}
        </Button>
      )}
    </div>
  );
}
