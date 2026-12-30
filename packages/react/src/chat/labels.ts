import { useLabels, type CompleteLabels } from "../provider/localization.js";
import type { ChatStatus } from "./session.js";

export interface ChatLabels {
  /**
   * Names the questions for assistive technology, and in view with `showAuthor`.
   * @default "You"
   */
  user?: string;
  /**
   * The same for the replies.
   * @default "Assistant"
   */
  assistant?: string;
  /**
   * The name of the scrolling conversation.
   * @default "Conversation"
   */
  transcript?: string;
  /**
   * Shown before the first message.
   * @default "Ask a question to begin."
   */
  empty?: string;
  /**
   * The status until a reply has its first content.
   * @default "Waiting for a reply…"
   */
  sending?: string;
  /**
   * The status while a reply arrives.
   * @default "Reply in progress"
   */
  streaming?: string;
  /**
   * The status while tools wait for the reader.
   * @default "Waiting for your approval"
   */
  awaiting?: string;
  /**
   * Announced when a reply is there.
   * @default "Reply complete"
   */
  complete?: string;
  /**
   * The status of a failed reply. A function can explain the error, which is undefined if `onSend` was refused.
   * @default "Reply failed. Try again."
   */
  failed?: string | ((error: unknown) => string);
  /**
   * The status of a reply that the reader stopped.
   * @default "Stopped"
   */
  stopped?: string;
  /**
   * The button that returns a reader to the end of the conversation.
   * @default "Jump to latest"
   */
  latest?: string;
  /**
   * The same button once more of a reply has arrived below.
   * @default "New reply below"
   */
  newContent?: string;
  /**
   * Marks a reply that broke off.
   * @default "Reply interrupted"
   */
  interrupted?: string;
  /**
   * Marks a question that got no reply. Its latest attempt shows the status instead.
   * @default "Not answered"
   */
  unanswered?: string;
  /**
   * Asks the last question again after a failure or a stop.
   * @default "Retry"
   */
  retry?: string;
  /**
   * The button that returns what an unanswered edit replaced.
   * @default "Restore previous version"
   */
  restore?: string;
  /**
   * The name of the message field.
   * @default "Message"
   */
  prompt?: string;
  /**
   * Shown in an empty message field, also in that of an edit. When this is blank too, the field shows `prompt`.
   * @default ""
   */
  placeholder?: string;
  /**
   * The button that sends a message or an edit.
   * @default "Send"
   */
  send?: string;
  /**
   * The same button while a reply can be stopped.
   * @default "Stop"
   */
  stop?: string;
  /**
   * Shown beside Stop until `onSend` has accepted or refused a message.
   * @default "Sending…"
   */
  submitting?: string;
  /**
   * Explains why Enter sends nothing while a reply is running.
   * @default "Wait for the reply to finish, or stop it."
   */
  busy?: string;
  /**
   * The list of files in the composer.
   * @default "Attached files"
   */
  attachments?: string;
  /** The button that takes a file out of the composer. English reads "Remove tide-log.csv". */
  removeFile?: (name: string) => string;
  /**
   * The message for dropped or pasted files that do not match `accept`, and for folders. It receives their names.
   * English reads "File type not accepted: report.pdf".
   */
  wrongType?: (names: string) => string;
  /**
   * The button that copies the text and code of a reply.
   * @default "Copy reply"
   */
  copy?: string;
  /**
   * Announced once the reply is copied. The button shows a tick for that moment.
   * @default "Copied"
   */
  copied?: string;
  /**
   * Shown and announced when the browser does not let the page copy.
   * @default "Select the text and copy it manually."
   */
  copyFailed?: string;
  /**
   * The button that asks for another reply to the last question.
   * @default "Regenerate"
   */
  regenerate?: string;
  /**
   * The button that opens a question for editing, and the field with its text.
   * @default "Edit question"
   */
  edit?: string;
  /**
   * What an edit does to the rest of the conversation.
   * @default "Sending replaces the messages after this question."
   */
  editReplaces?: string;
  /**
   * Closes the field of an edit.
   * @default "Cancel"
   */
  cancel?: string;
  /**
   * What assistive technology hears after the title of a cited site or the name of a file there.
   * @default "Opens in a new tab"
   */
  newTab?: string;
  /**
   * Opens what the model thought before it answered.
   * @default "Reasoning"
   */
  reasoning?: string;
  /**
   * The state of a tool, after its name.
   * @default { pending: "In progress", success: "Completed", failed: "Failed", stopped: "Stopped", awaiting: "Waiting for approval", denied: "Denied" }
   */
  tools?: {
    /** The tool runs. */
    pending?: string;
    /** The tool did its work. */
    success?: string;
    /** The tool, or the reply it belongs to, failed. */
    failed?: string;
    /** The reader stopped the reply while the tool ran or waited. */
    stopped?: string;
    /** The tool waits for the reader. */
    awaiting?: string;
    /** The reader denied the tool, or went on without a choice. */
    denied?: string;
  };
  /**
   * The button that lets a waiting tool run.
   * @default "Approve"
   */
  approve?: string;
  /**
   * The button that keeps a waiting tool from running.
   * @default "Deny"
   */
  deny?: string;
  /**
   * The accessible name of Approve, which also says which tool. It receives the visible text too, and has to contain it.
   * English reads "Approve Delete station 4".
   */
  approveTool?: (name: string, approve: string) => string;
  /** The accessible name of Deny, as for `approveTool`. */
  denyTool?: (name: string, deny: string) => string;
  /**
   * What an approved tool shows while others still wait. Then `tools` has the words.
   * @default "Approved"
   */
  approved?: string;
}
export type Wording = CompleteLabels["chat"];
// Renaming only the visible text of a button also renames it for assistive technology.
const action = (name: string, text: string) => text + " " + name;
const english: Wording = {
  user: "You",
  assistant: "Assistant",
  transcript: "Conversation",
  empty: "Ask a question to begin.",
  sending: "Waiting for a reply…",
  streaming: "Reply in progress",
  awaiting: "Waiting for your approval",
  complete: "Reply complete",
  failed: "Reply failed. Try again.",
  stopped: "Stopped",
  latest: "Jump to latest",
  newContent: "New reply below",
  interrupted: "Reply interrupted",
  unanswered: "Not answered",
  retry: "Retry",
  restore: "Restore previous version",
  prompt: "Message",
  placeholder: "",
  send: "Send",
  stop: "Stop",
  submitting: "Sending…",
  busy: "Wait for the reply to finish, or stop it.",
  attachments: "Attached files",
  removeFile: (name) => "Remove " + name,
  wrongType: (names) => "File type not accepted: " + names,
  copy: "Copy reply",
  copied: "Copied",
  copyFailed: "Select the text and copy it manually.",
  regenerate: "Regenerate",
  edit: "Edit question",
  editReplaces: "Sending replaces the messages after this question.",
  cancel: "Cancel",
  newTab: "Opens in a new tab",
  reasoning: "Reasoning",
  tools: {
    pending: "In progress",
    success: "Completed",
    failed: "Failed",
    stopped: "Stopped",
    awaiting: "Waiting for approval",
    denied: "Denied",
  },
  approve: "Approve",
  deny: "Deny",
  approveTool: action,
  denyTool: action,
  approved: "Approved",
};
/** English, then the provider's labels, then those of the chat or of one part of it. */
export const useChatLabels = (own: ChatLabels | undefined) => useLabels("chat", english, own);

/** The words for a status, the same in the transcript and in the announcement of the composer. */
export function describeStatus(status: ChatStatus, labels: Wording, error?: unknown) {
  if (status === "idle") return "";
  const words = labels[status];
  return typeof words === "function" ? words(error) : words;
}
