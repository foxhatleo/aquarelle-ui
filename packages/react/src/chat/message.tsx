"use client";
import { shallowEqual } from "@mantine/hooks";
import { memo, type ReactNode } from "react";

import { CodeBlock } from "../code/block.js";
import { rootProps, splitRoot, type RootProps } from "../state/root.js";
import { File, Source } from "./file.js";
import { useChatLabels, type ChatLabels, type Wording } from "./labels.js";
import type { ChatPart } from "./parts.js";
import type { Message } from "./session.js";
import { Details, Words } from "./text.js";
import { Approval, Tool } from "./tool.js";
/** Draws a part of a message. Return undefined for the standard rendering, and false to leave the part out. */
export type RenderPart = (part: ChatPart, message: Message) => ReactNode;
/** Root attributes go to the article. */
export interface ChatMessageProps extends RootProps<HTMLElement> {
  /** A question or a reply. Keep it the same object until it changes, so that it does not render again. */
  message: Message;
  /** Replace the provider's labels here. */
  labels?: ChatLabels | undefined;
  /**
   * Shows the name of the speaker above the message. Assistive technology hears it either way. Translate it with
   * `labels.user` and `labels.assistant`.
   * @default false
   */
  showAuthor?: boolean | undefined;
  /** Draws parts in a way of your own. A new function renders every message again, so define it once. */
  renderPart?: RenderPart | undefined;
  /** Adds a line below a question or a finished reply, such as the model that wrote it. Keep the function as well. */
  renderMeta?: ((message: Message) => ReactNode) | undefined;
  /**
   * Adds Approve and Deny to a tool that waits for the reader. Pass it only while the session does. The tool with its
   * input is shown whatever `renderPart` makes of it.
   */
  onToolDecision?: ((approvalId: string, approved: boolean) => void) | undefined;
}
/** The labels of its own that a message shows. The others may change without rendering it again. */
const wording = ["user", "assistant", "interrupted", "unanswered", "newTab", "reasoning", "tools", "approved"] as const;
function content(part: ChatPart, labels: Wording) {
  const { newTab } = labels;
  switch (part.type) {
    case "text":
      return part.text.trim() ? <Words text={part.text} /> : null;
    case "citation":
      return <Source title={part.title} href={part.href} newTab={newTab} />;
    case "file":
      return <File part={part} newTab={newTab} />;
    case "reasoning":
      return part.text.trim() ? <Details summary={<bdi>{labels.reasoning}</bdi>} text={part.text} /> : null;
    case "code":
      // The part comes from outside, so it never sets attributes of the panel such as `style` or `id`.
      return (
        <CodeBlock
          source={part.source}
          {...(part.filename !== undefined ? { filename: part.filename } : {})}
          {...(part.language !== undefined ? { language: part.language } : {})}
        />
      );
    case "tool":
      return <Tool part={part} labels={labels} />;
    default:
      // Data belongs to the application, which draws it with `renderPart`.
      return null;
  }
}
// Labels written inline are a new object on every render, so compare their words. A new renderer always counts as a
// change, because it can depend on a language or a permission that only its owner knows.
function sameMessage({ labels: before, ...a }: ChatMessageProps, { labels: after, ...b }: ChatMessageProps) {
  return (
    shallowEqual(a, b) &&
    // Only a message with buttons shows their words.
    (!b.onToolDecision || before === after) &&
    wording.every((key) => shallowEqual(before?.[key], after?.[key]))
  );
}
export const ChatMessage = memo(function ChatMessage(props: ChatMessageProps) {
  const [root, own] = splitRoot<HTMLElement, ChatMessageProps>(props);
  const { message, showAuthor, renderPart, renderMeta, onToolDecision } = own;
  const labels = useChatLabels(props.labels);
  const user = message.author === "user";
  const author = labels[message.author];
  const meta = renderMeta?.(message);
  return (
    <article aria-label={author} {...rootProps("aq-turn", root)} data-author={message.author}>
      {showAuthor && (
        <header>
          <bdi>{author}</bdi>
        </header>
      )}
      {message.parts.map((part, i) => {
        const drawn = renderPart?.(part, message);
        if (part.type === "tool" && part.approvalId)
          return (
            <div key={i}>
              {drawn}
              <Approval part={part} labels={labels} onToolDecision={onToolDecision} />
            </div>
          );
        const rendered = drawn ?? content(part, labels);
        return rendered === false || rendered === null ? null : <div key={i}>{rendered}</div>;
      })}
      {message.interrupted &&
        (user ||
          message.parts.some((part) => part.type !== "tool" || !["failed", "stopped"].includes(part.status))) && (
          <small className="aq-interrupted">{user ? labels.unanswered : labels.interrupted}</small>
        )}
      {meta != null && <footer>{meta}</footer>}
    </article>
  );
}, sameMessage);
