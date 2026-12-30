"use client";
import { useRef, useState } from "react";

import { useDispose } from "../state/dispose.js";
import { rootProps, splitRoot, type RootProps } from "../state/root.js";
import { useStore } from "../state/store.js";
import { useAttach } from "./attach.js";
import { Prompt, type ComposerOptions } from "./composer.js";
import type { ChatMessageProps } from "./message.js";
import { createSession, type ChatActions, type ChatStream, type Message, type SessionOptions } from "./session.js";
import { History } from "./transcript.js";

type Shared = ComposerOptions &
  Pick<ChatMessageProps, "showAuthor" | "renderPart" | "renderMeta"> & {
    /**
     * `inline` grows with the first question to `--aq-chat-block-size` and then keeps that height. `fill` takes the
     * height of its container, which needs one of its own.
     * @default "inline"
     */
    layout?: "inline" | "fill";
  } & RootProps<HTMLElement>;
type Managed = Shared &
  SessionOptions & {
    /** Answers a question, and again to retry, regenerate, edit or continue after a choice of the reader. */
    stream: ChatStream;
    /**
     * The conversation to start with, for a chat that keeps its own.
     * @default []
     */
    defaultMessages?: readonly Message[];
    session?: never;
    onSend?: never;
    onStop?: never;
    onRetry?: never;
    onRegenerate?: never;
    onEdit?: never;
    onRestore?: never;
    onToolDecision?: never;
  };
type External = Shared &
  ChatActions & { stream?: never; defaultMessages?: never } & Partial<Record<keyof SessionOptions, never>>;
/** Root attributes go to the section. */
export type ChatProps = Managed | External;
/** Keeps a conversation and runs its requests. Spread the result on a Chat, or read its messages for another layout. */
export function useChatSession(
  stream: ChatStream,
  initial: readonly Message[] = [],
  options: SessionOptions = {},
): Required<Omit<ChatActions, "onRestore">> & {
  /** Returns what an edit replaced. Undefined while there is nothing to return to. */
  onRestore: (() => void) | undefined;
  /** Shows another conversation. This ends a running reply and leaves nothing to retry. */
  setMessages: (messages: readonly Message[]) => void;
} {
  const [store] = useState(() => createSession(initial));
  const session = useStore(store);
  useDispose(store.stop);
  return {
    session,
    onSend: (text, settings, attachments) => store.send(stream, text, settings, options, attachments),
    onStop: store.stop,
    onRetry: () => {
      void store.retry(stream, options);
    },
    onRegenerate: (id, settings) => {
      void store.regenerate(stream, id, settings, options);
    },
    onEdit: (id, text) => {
      void store.edit(stream, id, text, options);
    },
    onToolDecision: (approvalId, approved) => {
      void store.decide(stream, approvalId, approved, options);
    },
    onRestore: store.canRestore() ? store.restore : undefined,
    setMessages: store.setMessages,
  };
}
function Conversation(props: External) {
  const [root, own] = splitRoot<HTMLElement, External>(props);
  const { session, onRegenerate, onEdit, onRestore, onToolDecision, showAuthor, renderPart, renderMeta, ...others } =
    own;
  const { layout = "inline", suggestions, ...rest } = others;
  const field = useRef<HTMLTextAreaElement>(null);
  const { area, ...attach } = useAttach(rest, field);
  const pending = useState(false);
  // Counts the requests that do not repeat the question in the composer.
  const [turn, setTurn] = useState(0);
  const settled = session.status === "failed" || session.status === "stopped";
  const started = session.messages.some((message) => message.author === "user");
  /** An action in the transcript leaves with its row, so continue in the field. */
  function take<T extends unknown[]>(action: ((...args: T) => void) | undefined) {
    if (!action) return undefined;
    return (...args: T) => {
      field.current?.focus();
      action(...args);
    };
  }
  /** As above, for a request that leaves the question in the composer unsent. It waits until the host has answered. */
  function turnTo<T extends unknown[]>(action: ((...args: T) => void) | undefined) {
    if (!action || pending[0]) return undefined;
    return take((...args: T) => {
      setTurn((n) => n + 1);
      action(...args);
    });
  }
  const { settings } = rest;
  return (
    <section {...rootProps("aq-chat", root)} {...area} data-layout={layout} data-started={started || undefined}>
      <History
        submitKey={rest.submitKey}
        messages={session.messages}
        // While a new question waits for the host, repeating the last turn would send two requests.
        status={pending[0] && settled ? "idle" : session.status}
        error={session.error}
        onRetry={take(rest.onRetry)}
        onRestore={turnTo(onRestore)}
        onToolDecision={pending[0] ? undefined : onToolDecision}
        onEdit={turnTo(onEdit)}
        onRegenerate={turnTo(
          onRegenerate && ((id) => onRegenerate(id, ...(settings ? [Object.freeze({ ...settings })] : []))),
        )}
        labels={rest.labels}
        showAuthor={showAuthor}
        renderPart={renderPart}
        renderMeta={renderMeta}
      />
      <Prompt
        {...rest}
        {...attach}
        field={field}
        pending={pending}
        turn={turn}
        status={session.status}
        error={session.error}
        {...(suggestions && !started ? { suggestions } : {})}
      />
    </section>
  );
}
function Local({ stream, defaultMessages, onError, generateId, ...rest }: Managed) {
  const actions = useChatSession(stream, defaultMessages, { onError, generateId });
  return <Conversation {...rest} {...actions} />;
}
export function Chat(props: ChatProps) {
  return props.stream ? <Local {...props} /> : <Conversation {...props} />;
}
