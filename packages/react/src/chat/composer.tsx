"use client";
import { Textarea } from "@mantine/core";
import { useId, useRef, useState, type ReactNode, type RefObject } from "react";

import { ArrowUpBold, FileBold, StopFill, XBold } from "../icons/phosphor.js";
import { ActionIcon, Button } from "../state/actions.js";
import { editedValue, restoreCaret, useEarlyInput } from "../state/hydration.js";
import type { Ownership } from "../state/model.js";
import { rootProps, splitNames, splitRoot, type RootProps } from "../state/root.js";
import { useAttach, type Note } from "./attach.js";
import { useDraft, type Pending } from "./draft.js";
import { useSendKey } from "./keys.js";
import { describeStatus, useChatLabels, type ChatLabels } from "./labels.js";
import type { ChatAttachment } from "./parts.js";
import type { ChatActions, ChatSettings, ChatStatus } from "./session.js";

/** What Chat passes on to its composer. */
export type ComposerOptions = Ownership<string, "draft", "defaultDraft"> &
  Ownership<readonly ChatAttachment[], "attachments", "defaultAttachments"> & {
    /** The text of the message field when the application owns it. Pair it with `onDraftChange`. */
    draft?: string;
    /**
     * The text to start with in a field that owns it.
     * @default ""
     */
    defaultDraft?: string;
    /** Receives the text on every change, also when it is sent and when a question without a reply returns. */
    onDraftChange?: (value: string) => void;
    /** The files of the next question when the application owns the list. It also uploads and stores them. */
    attachments?: readonly ChatAttachment[];
    /**
     * The files to start with in a composer that owns the list.
     * @default []
     */
    defaultAttachments?: readonly ChatAttachment[];
    /** Receives the files that remain when one is removed, when they are sent, and when a failed question returns. */
    onAttachmentsChange?: (attachments: readonly ChatAttachment[]) => void;
    /**
     * Receives files that the reader drops on the chat or on a Composer of your own, or pastes into the message field.
     * Upload them and add them to `attachments`, as for files from a picker in `controls`, which can call the same
     * function. Without it, the browser handles a drop, and opens the file.
     */
    onAttach?: ((files: File[]) => void) | undefined;
    /**
     * Which files `onAttach` receives, as in the `accept` attribute of your picker. The composer names the others, and
     * folders. Name extensions as well as types, because systems disagree on the type of a file such as a CSV.
     */
    accept?: string | undefined;
    /** Starters above an empty field. Choosing one fills the field. Chat shows them until the first question. */
    suggestions?: readonly string[];
    /**
     * Controls beside the send button, such as a model or a file picker, which are as high with the size `xs`. The
     * application owns their state.
     */
    controls?: ReactNode;
    /** What the reader chose with `controls`. Each question keeps a copy, and its retries repeat it. */
    settings?: ChatSettings;
    /**
     * The key that sends. With `mod+enter`, Enter adds a line and Command or Control with Enter sends, which it does in
     * both cases. By default a touch screen without a mouse uses `mod+enter`, because its keyboard has no Shift+Enter.
     * @default "enter", or "mod+enter" on a touch screen
     */
    submitKey?: "enter" | "mod+enter";
    /** Replace the provider's labels here. */
    labels?: ChatLabels | undefined;
  };
type OwnProps = ComposerOptions &
  Pick<ChatActions, "onSend" | "onStop" | "onRetry"> & {
    /** The status of the session. It decides between Send and Stop, and tells how the last reply went. */
    status: ChatStatus;
    /** Why the reply failed, for a `labels.failed` function. */
    error?: unknown;
  };
/** Root attributes go to the element around the suggestions and the field. A name turns it into a group. */
export type ComposerProps = OwnProps & RootProps<HTMLDivElement>;
export function Composer(props: ComposerProps) {
  const [root, own] = splitRoot<HTMLDivElement, ComposerProps>(props);
  const field = useRef(null);
  const { area, ...attach } = useAttach(own, field);
  return <Prompt {...own} {...attach} root={{ ...root, ...area }} field={field} pending={useState(false)} />;
}
type PromptProps = OwnProps & {
  root?: RootProps<HTMLDivElement>;
  field: RefObject<HTMLTextAreaElement | null>;
  pending: Pending;
  note: Note;
  /** Whether files that would count are over the area around the composer. */
  over: boolean;
  /** Changes when a request starts that does not repeat the question in the field, such as an edit of another one. */
  turn?: number;
};
/** The composer with its field and its wait for the host in reach, so Chat can move focus and hold back Retry. */
export function Prompt({ root = {}, field: input, pending, note: [note, say], over, turn = 0, ...props }: PromptProps) {
  const [names, attributes] = splitNames(root);
  const { suggestions, controls, error } = props;
  const labels = useChatLabels(props.labels);
  const { text, files, edit, remove, send, stop, busy, canSend, waiting, refused, phase } = useDraft(
    props,
    input,
    pending,
    say,
    turn,
  );
  const sendKey = useSendKey(props.submitKey, () => void send());
  const clicked = useRef(-Infinity);
  const id = useId();
  useEarlyInput(
    () => editedValue(id),
    (value) => {
      edit(value);
      restoreCaret(input.current);
    },
  );
  // A request that nobody has acknowledged can be stopped too.
  const stoppable = busy || waiting;
  const action = stoppable ? labels.stop : labels.send;
  function words() {
    if (note) return note === true ? labels.busy : labels.wrongType(note);
    // Until the host takes over a message, it has not been sent.
    return waiting ? labels.submitting : describeStatus(phase, labels, refused ? undefined : error);
  }
  // The transcript shows the progress of a reply. Other states have no better place than beside the button.
  const visible = note || waiting || phase === "failed" || phase === "stopped" || phase === "awaiting";
  return (
    <div {...rootProps("aq-compose", attributes)} {...(Object.keys(names).length > 0 && { role: "group", ...names })}>
      {suggestions?.length && phase === "idle" ? (
        // Text hides the row but keeps its space, so choosing one does not move the field.
        <div className="aq-chat-row" style={text ? { visibility: "hidden" } : {}}>
          {suggestions.map((prompt) => (
            <Button
              className="aq-suggestion"
              variant="default"
              size="xs"
              key={prompt}
              onClick={() => {
                edit(prompt);
                input.current?.focus();
              }}
            >
              {prompt}
            </Button>
          ))}
        </div>
      ) : null}
      <div className="aq-prompt" data-over={over || undefined} data-compact={controls == null || undefined}>
        {/* Reads out files that arrive, wherever they come from. */}
        <div aria-live="polite">
          {files.length > 0 && (
            <ul className="aq-files" aria-label={labels.attachments}>
              {files.map(({ id: key, name }) => {
                const label = labels.removeFile(name);
                return (
                  <li key={key}>
                    <FileBold size={16} />
                    <bdi>{name}</bdi>
                    <ActionIcon
                      size="xs"
                      variant="subtle"
                      color="neutral"
                      aria-label={label}
                      title={label}
                      disabled={waiting}
                      onClick={(event) => {
                        // The next file moves under the pointer, so a double click would remove that one too.
                        if (event.detail > 1) return;
                        input.current?.focus();
                        remove(key);
                      }}
                    >
                      <XBold size={14} />
                    </ActionIcon>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <Textarea
          ref={input}
          id={id}
          aria-label={labels.prompt}
          placeholder={labels.placeholder || labels.prompt}
          value={text}
          readOnly={waiting}
          onChange={(e) => edit(e.currentTarget.value)}
          autosize
          minRows={1}
          maxRows={8}
          variant="unstyled"
          {...sendKey}
        />
        <div className="aq-composer-actions">
          {controls}
          <output
            data-phase={note && note !== true ? "failed" : phase}
            data-refused={refused || !!note || undefined}
            data-quiet={!visible || undefined}
          >
            {(note || phase !== "idle") && <bdi>{words()}</bdi>}
          </output>
          <ActionIcon
            className="aq-send"
            size="xs"
            aria-label={action}
            title={action}
            {...(!stoppable && !canSend ? { "data-disabled": true } : {})}
            aria-disabled={!stoppable && !canSend}
            onClick={(event) => {
              // One button sends and stops, so the second half of a double click must not undo the first. Browsers count
              // clicks for longer than that, and a click after a moment is meant.
              if (event.detail > 1 && event.timeStamp - clicked.current < 250) return;
              clicked.current = event.timeStamp;
              input.current?.focus();
              if (stoppable) stop();
              else void send();
            }}
          >
            {stoppable ? <StopFill size={16} /> : <ArrowUpBold size={16} />}
          </ActionIcon>
        </div>
      </div>
    </div>
  );
}
