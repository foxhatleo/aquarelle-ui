import { shallowEqual } from "@mantine/hooks";

import {
  approvalIds,
  choose,
  endsWaiting,
  hasPending,
  reopen,
  seal,
  settle,
  unchosen,
  undecided,
  waits,
  type ToolApproval,
} from "./approvals.js";
import { append, rank, replace, sameFiles, submitted, type ChatAttachment, type ChatPart } from "./parts.js";

/** Display-safe, flat request options. Keep credentials and private instructions outside chat history. */
export type ChatSettings = Readonly<Record<string, string | number | boolean>>;
export interface Message {
  /** The settings that a question was asked with, and its reply. */
  settings?: ChatSettings;
  /** Unique in the conversation, and wherever the application stores messages. */
  id: string;
  /** Who speaks: "user" for a question, "assistant" for a reply. */
  author: "user" | "assistant";
  /** The content in order. */
  parts: readonly ChatPart[];
  /**
   * A reply that broke off, or a question that got no reply. The mark stays when later turns arrive.
   * @default false
   */
  interrupted?: boolean;
}
/** `awaiting` means that the last reply has ended with tools for the reader to approve or deny. */
export type ChatStatus = "idle" | "sending" | "streaming" | "awaiting" | "complete" | "stopped" | "failed";
export interface ChatSession {
  /** The conversation in order. Publish it together with its status. */
  messages: readonly Message[];
  /** What the last reply is doing, or how it ended. */
  status: ChatStatus;
  /** Why the reply failed. Set only while `status` is `failed`. */
  error?: unknown;
}
/**
 * What made the reader ask: a new message, Retry, Regenerate, an edited question, or the last choice on tools that waited.
 */
export type StreamReason = "send" | "retry" | "regenerate" | "edit" | "approval";
export interface StreamRequest {
  /**
   * Why this request was sent. `retry` repeats the last one after a failure or a stop. Regenerate, and Retry after the
   * reader stopped a reply that waited for approval, ask for another reply with `regenerate`.
   */
  reason: StreamReason;
  /**
   * Names the reply that the reader asked for. A retry has the key of the request that it repeats, and any other request
   * a new one. A server can answer a known key with the reply that it saved for it.
   */
  idempotencyKey: string;
  /** The settings of the question. */
  settings?: ChatSettings;
  /** Blank if the question is only files. */
  prompt: string;
  /** The files of the question, which its message in `messages` holds too. */
  attachments?: readonly ChatAttachment[];
  /**
   * What the reader approved and denied, for a request that continues the last message. Run the approved ones, report on
   * each with its `id`, and go on. The same choices can arrive again after a failure, so run each `approvalId` once.
   */
  approvals?: readonly {
    /** The `approvalId` of the tool. */
    approvalId: string;
    /** The `id` of the tool, for the part that reports its result. */
    id: string;
    /** The name of the tool. */
    name: string;
    /** The input that the reader saw. Run the tool with this one. */
    input?: unknown;
    /** False if the reader denied it. */
    approved: boolean;
  }[];
  /** The conversation up to the question, or up to the reply that goes on. */
  messages: readonly Message[];
  /** Aborts when the reader stops the reply or something replaces it. Pass it to your network client. */
  signal: AbortSignal;
}
/** Yields a reply: strings for its text, and parts for the rest. Whatever it throws ends the reply as failed. */
export type ChatStream = (request: StreamRequest) => AsyncIterable<string | ChatPart>;
export interface SessionOptions {
  /**
   * Runs once for each reply that fails, with the request that caused it. Stopping a reply is not a failure.
   * Without a handler the error is logged with `console.error`, in production too.
   */
  onError?: ((error: unknown, request: StreamRequest) => void) | undefined;
  /**
   * Creates the ID of each new message. IDs have to be unique wherever the application stores messages.
   * @default crypto.randomUUID
   */
  generateId?: (() => string) | undefined;
}
export type ChatActions = {
  /** The conversation and its status. */
  session: ChatSession;
  /**
   * Takes a question. Return true to accept it, and false to refuse it, which returns the text to the field. The last
   * arguments are left out when they are empty.
   */
  onSend: (
    prompt: string,
    settings?: ChatSettings,
    attachments?: readonly ChatAttachment[],
  ) => boolean | Promise<boolean>;
  /** Ends the reply that runs, or a question that has not been accepted yet. */
  onStop: () => void;
  /** Repeats the last request after a failure or a stop. */
  onRetry: () => void;
  /** Replaces the last reply, with the current settings. Without this, no Regenerate button is shown. */
  onRegenerate?: (messageId: string, settings?: ChatSettings) => void;
  /**
   * Asks a question again with another text, in place of the messages after it. The question keeps its settings and
   * files. Without this, no Edit button is shown.
   */
  onEdit?: (messageId: string, text: string) => void;
  /** Returns the messages that an edit replaced. Pass it only while the edited question has no answer. */
  onRestore?: (() => void) | undefined;
  /**
   * Takes the choice of the reader on a waiting tool. Only the first choice on an `approvalId` counts. Continue the reply
   * once every tool has one. Without this, no Approve and Deny buttons are shown.
   */
  onToolDecision?: (approvalId: string, approved: boolean) => void;
};
/** A question for the stream. Its `messages` end with it. */
type Submission = Omit<StreamRequest, "signal" | "approvals" | "reason" | "idempotencyKey">;
interface Attempt {
  submission: Submission;
  reason: StreamReason;
  /** Set once it has been sent. Until then the request is a new one. */
  key?: string;
  /** For a reply that goes on: how many of its parts the reader saw when choosing, and all choices on them so far. */
  resumed?: { size: number; approvals: readonly ToolApproval[] };
  /** The approved tools that had not reported back when the attempt ended. */
  unsettled?: readonly string[];
}

function interrupt(messages: readonly Message[], outcome: "failed" | "stopped"): readonly Message[] {
  const last = messages.at(-1);
  if (!last || (last.author === "user" && last.interrupted)) return messages;
  if (last.author === "user") return [...messages.slice(0, -1), { ...last, interrupted: true }];
  return [...messages.slice(0, -1), { ...last, parts: settle(last.parts, outcome), interrupted: true }];
}

/** Change the parts of the last message, which is a reply. */
function revise(messages: readonly Message[], change: (parts: readonly ChatPart[]) => ChatPart[]): readonly Message[] {
  const reply = messages.at(-1);
  if (reply?.author !== "assistant") return messages;
  const { interrupted: _, ...rest } = reply;
  return [...messages.slice(0, -1), { ...rest, parts: change(reply.parts) }];
}

/** The question whose reply waits for the reader at the end of a conversation. */
function waitingFor(messages: readonly Message[]): Submission | undefined {
  const i = messages.findLastIndex(({ author }) => author === "user");
  const question = messages[i];
  // A reply between the question and the one that waits is being replaced, as in the request that asked for it.
  const before = messages.slice(0, question ? i + 1 : -1);
  if (!endsWaiting(messages, before)) return undefined;
  const { settings } = messages.at(-1)!;
  const asked = question ? submitted(question.id, question.parts) : { prompt: "" };
  return { ...(settings ? { settings } : {}), ...asked, messages: before };
}

/** What a request finds in the transcript: the reply that it continues, and the replies that it is to replace. */
function found(shown: readonly Message[], { submission, resumed }: Attempt) {
  // A reply that goes on comes last, after the ones it is to replace.
  const own = resumed ? shown.at(-1) : undefined;
  const before = own ? shown.slice(0, -1) : shown;
  const replaced = before.slice(submission.messages.length);
  const whole = replaced.some(({ interrupted }) => !interrupted);
  const earlier = Math.max(0, ...replaced.map((message) => rank(message.parts)));
  return {
    own,
    seen: own ? own.parts.slice(0, resumed?.size) : [],
    // What an earlier attempt to go on had brought, until this one brings as much.
    tail: own ? own.parts.slice(resumed?.size) : [],
    earlier,
    // Tool activity is enough to replace another broken attempt. A complete reply waits for more, or for the end.
    enough: whole ? 2 : earlier,
    kept: earlier || whole ? before : undefined,
  };
}

function randomId(): string {
  // Browsers leave randomUUID out on insecure origins, such as a preview on the local network.
  return crypto.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(1);
}

// Each request owns its cancellation signal. A late chunk must never update a replacement request.
export function createSession(initial: readonly Message[]) {
  let active: AbortController | undefined;
  // What runs, or what Retry and the choices of the reader go on from.
  let latest: Attempt | undefined;
  // The transcript to return to if a retry ends before its reply ranks as high as the earlier one.
  let kept: readonly Message[] | undefined;
  // The transcript before an edit, until a reply has output.
  let previous: readonly Message[] | undefined;
  let snapshot = load(initial);
  const subscribers = new Set<() => void>();
  /** Take over a conversation, which can end with a reply that still waits for the reader. */
  function load(messages: readonly Message[]): ChatSession {
    const submission = waitingFor(messages);
    latest = submission && { submission, reason: "regenerate" };
    return submission ? { messages: revise(messages, unchosen), status: "awaiting" } : { messages, status: "idle" };
  }
  function publish(status: ChatStatus, messages = snapshot.messages, failure?: { error: unknown }) {
    snapshot = { messages, status, ...failure };
    for (const fn of subscribers) fn();
  }
  function end(outcome: "failed" | "stopped", failure?: { error: unknown }) {
    active = undefined;
    const resumed = latest?.resumed;
    if (latest && resumed) {
      const open = snapshot.messages.at(-1)?.parts.filter((part) => part.type === "tool" && part.status === "pending");
      const ids = approvalIds(open ?? []);
      latest = { ...latest, unsettled: ids.filter((id) => resumed.approvals.some((sent) => sent.approvalId === id)) };
    }
    // A tool that was approved may have run, so its reply stays in view beside the one it was to replace.
    publish(outcome, (!resumed && kept) || interrupt(snapshot.messages, outcome), failure);
  }
  /** The transcript to go on from. Whatever waits in it is denied, because the reader moved on. */
  function moveOn() {
    const { messages, status } = snapshot;
    return status === "awaiting" ? revise(messages, (parts) => settle(parts, "denied")) : messages;
  }
  function stop() {
    if (latest && snapshot.status === "awaiting") {
      // Nothing goes on, so Retry asks the question again. The reply had ended, so it asks for another one.
      latest = { submission: latest.submission, reason: "regenerate" };
      publish("stopped", interrupt(moveOn(), "stopped"));
      return;
    }
    const task = active;
    if (!task) return;
    end("stopped");
    task.abort();
  }
  async function run(
    stream: ChatStream,
    attempt: Attempt,
    shown: readonly Message[],
    { onError, generateId = randomId }: SessionOptions = {},
  ) {
    const { submission, resumed, reason, key = randomId() } = attempt;
    const { messages, settings } = submission;
    const task = new AbortController();
    active = task;
    latest = { ...attempt, reason: "retry", key };
    const start = found(shown, attempt);
    const { own, tail, earlier, enough } = start;
    kept = start.kept;
    let base = start.seen;
    const used = approvalIds([...messages.flatMap((message) => message.parts), ...base]);
    const head: Omit<Message, "parts"> = own ?? {
      ...(settings ? { settings } : {}),
      id: generateId(),
      author: "assistant",
    };
    const request: StreamRequest = {
      ...submission,
      ...(resumed ? { messages: [...messages, { ...head, parts: base }], approvals: resumed.approvals } : {}),
      reason,
      idempotencyKey: key,
      signal: task.signal,
    };
    let parts: ChatPart[] = [];
    let reported = 0;
    const reached = () => Math.max(reported, rank(parts));
    const reply = (): Message => ({ ...head, parts: [...base, ...(reached() < rank(tail) ? tail : parts)] });
    function fail(error: unknown) {
      // An aborted or replaced request has nothing left to report.
      if (active !== task) return false;
      end("failed", { error });
      if (onError) onError(error, request);
      else console.error(error);
      return false;
    }
    publish("sending", shown);
    try {
      for await (const part of stream(request)) {
        if (active !== task) return false;
        if (part === "") continue;
        const updated = typeof part === "string" ? undefined : replace(base, part);
        if (updated) {
          base = updated;
          reported = 1;
        } else parts = append(parts, part);
        if (reached() >= enough) kept = undefined;
        if (reached() === 2) previous = undefined;
        publish("streaming", [...(kept ?? messages), reply()]);
      }
      if (hasPending([...base, ...parts])) throw new Error("The reply ended while a tool was still in progress.");
      if (waits([...base, ...parts], used)) {
        if (active !== task) return false;
        active = undefined;
        base = [...base, ...parts];
        // Text of an attempt that broke off stays until a later one has some. New tools take the place of its tools.
        const text = reached() < rank(tail) ? tail.filter((part) => rank([part]) === 2) : [];
        latest = { submission, reason: "regenerate", resumed: { size: base.length, approvals: [] } };
        publish("awaiting", [...(kept ?? messages), { ...head, parts: [...base, ...text] }]);
        return true;
      }
      // After a denial there may be nothing left to say.
      const denied = resumed?.approvals.every(({ approved }) => !approved);
      if (!denied && reached() < (own ? rank(tail) : Math.max(earlier, 1)))
        throw new Error("The reply ended without any text, code, citation or file.");
    } catch (error) {
      return fail(error);
    }
    if (active !== task) return false;
    active = undefined;
    // Words that are left from an attempt that broke off are still incomplete.
    const ended = reached() < rank(tail) ? interrupt(snapshot.messages, "stopped") : snapshot.messages;
    publish("complete", kept && !own ? [...messages, reply()] : ended);
    return true;
  }
  const canRetry = () => !active && (snapshot.status === "stopped" || snapshot.status === "failed");
  const canRestore = () => !active && previous !== undefined;
  /** Show another conversation. Nothing of the current one can arrive or be repeated afterwards. */
  function setMessages(messages: readonly Message[]) {
    const task = active;
    active = kept = previous = undefined;
    const { status, messages: loaded } = load(messages);
    publish(status, loaded);
    task?.abort();
  }
  return {
    getSnapshot: () => snapshot,
    subscribe: (listener: () => void) => {
      subscribers.add(listener);
      return () => {
        subscribers.delete(listener);
      };
    },
    stop,
    send: async (
      stream: ChatStream,
      prompt: string,
      settings?: ChatSettings,
      options?: SessionOptions,
      attachments: readonly ChatAttachment[] = [],
    ) => {
      if (active || (!prompt.trim() && !attachments.length)) return false;
      const last = latest?.submission;
      if (
        latest &&
        !latest.resumed &&
        canRetry() &&
        last?.prompt === prompt &&
        shallowEqual(last.settings, settings) &&
        sameFiles(last.attachments, attachments)
      )
        return run(stream, latest, snapshot.messages, options);
      const context = settings ? { settings: Object.freeze({ ...settings }) } : {};
      const files = attachments.map((file) => ({ ...file }));
      const text: ChatPart[] = prompt.trim() ? [{ type: "text", text: prompt }] : [];
      const id = (options?.generateId ?? randomId)();
      const messages: Message[] = [...moveOn(), { ...context, author: "user", id, parts: [...text, ...files] }];
      const submission = { ...context, prompt, messages, ...(files.length ? { attachments: files } : {}) };
      return run(stream, { submission, reason: "send" }, messages, options);
    },
    regenerate: async (stream: ChatStream, messageId: string, settings?: ChatSettings, options?: SessionOptions) => {
      const messages = moveOn();
      const [question, reply] = messages.slice(-2);
      // A late click names a reply that is no longer the last one.
      if (active || reply?.id !== messageId || reply.author !== "assistant" || question?.author !== "user")
        return false;
      const context = settings ? { settings: Object.freeze({ ...settings }) } : {};
      const submission = { ...context, ...submitted(question.id, question.parts), messages: messages.slice(0, -1) };
      return run(stream, { submission, reason: "regenerate" }, messages, options);
    },
    edit: async (stream: ChatStream, messageId: string, text: string, options?: SessionOptions) => {
      const messages = moveOn();
      const i = messages.findIndex(({ id }) => id === messageId);
      const question = messages[i];
      if (active || question?.author !== "user") return false;
      const context = question.settings ? { settings: question.settings } : {};
      const id = (options?.generateId ?? randomId)();
      const parts: ChatPart[] = question.parts.filter(({ type }) => type !== "text");
      if (text.trim()) parts.unshift({ type: "text", text });
      const asked = submitted(id, parts);
      if (!asked.prompt && !asked.attachments) return false;
      const edited: Message[] = [...messages.slice(0, i), { ...context, id, author: "user", parts }];
      // While edits go without an answer, the version with answers stays the one to return to.
      previous ??= messages;
      return run(stream, { submission: { ...context, ...asked, messages: edited }, reason: "edit" }, edited, options);
    },
    canRestore,
    restore: () => {
      if (previous && canRestore()) setMessages(previous);
    },
    setMessages,
    decide: async (stream: ChatStream, approvalId: string, approved: boolean, options?: SessionOptions) => {
      const { status, messages } = snapshot;
      const chosen = status === "awaiting" ? choose(messages.at(-1)!.parts, approvalId, approved) : undefined;
      if (!chosen || !latest) return false;
      if (undecided(chosen)) {
        publish(
          "awaiting",
          revise(messages, () => chosen),
        );
        return true;
      }
      const { submission, resumed } = latest;
      const { parts, approvals } = seal(chosen, resumed?.approvals);
      return run(
        stream,
        { submission, reason: "approval", resumed: { size: resumed?.size ?? parts.length, approvals } },
        revise(messages, () => parts),
        options,
      );
    },
    retry: async (stream: ChatStream, options?: SessionOptions) => {
      if (!latest || !canRetry()) return false;
      const { resumed, unsettled = [] } = latest;
      if (!resumed) return run(stream, latest, snapshot.messages, options);
      const messages = revise(snapshot.messages, (parts) => reopen(parts, unsettled));
      if (!unsettled.length) return run(stream, latest, messages, options);
      publish("awaiting", messages);
      return true;
    },
  };
}
