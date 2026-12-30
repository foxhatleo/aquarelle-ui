import type { ChatPart } from "./parts.js";
import type { Message, StreamRequest } from "./session.js";

export type ToolPart = Extract<ChatPart, { type: "tool" }>;
export type ToolApproval = NonNullable<StreamRequest["approvals"]>[number];
/**
 * What the reader chose on a waiting tool, until the last choice of its reply sends them all. The key is a symbol, so a
 * saved copy of the conversation knows nothing of a choice that was never sent, and asks again.
 */
const choice = Symbol("choice");
type WaitingTool = Extract<ToolPart, { status: "awaiting" }> & { [choice]?: boolean };

const isWaiting = (part: ChatPart): part is WaitingTool => part.type === "tool" && part.status === "awaiting";
export const choiceOn = (part: ToolPart) => (part as WaitingTool)[choice];
export const hasPending = (parts: readonly ChatPart[]) =>
  parts.some((part) => part.type === "tool" && part.status === "pending");

/** Give tools that were still running or waiting the outcome of their reply. */
export const settle = (parts: readonly ChatPart[], outcome: "failed" | "stopped" | "denied"): ChatPart[] =>
  parts.map((part) =>
    isWaiting(part) || (part.type === "tool" && part.status === "pending" && outcome !== "denied")
      ? { ...part, status: outcome }
      : part,
  );

export const approvalIds = (parts: readonly ChatPart[]) =>
  parts.flatMap((part) => (part.type === "tool" && part.approvalId ? part.approvalId : []));

/**
 * Whether a reply that has ended waits for the reader. It throws if a choice could not be told from another one, because
 * the application uses the approval ID to run an action once.
 */
export function waits(parts: readonly ChatPart[], used: readonly string[]) {
  const seen = new Set(used);
  const waiting = parts.filter(isWaiting);
  for (const { id, approvalId } of waiting) {
    // Types cannot check what a server sends.
    if (!id) throw new Error("A tool that waits for approval needs an ID.");
    if (!approvalId?.trim() || seen.has(approvalId))
      throw new Error(`The approval ID "${approvalId}" is blank or already used.`);
    seen.add(approvalId);
  }
  return waiting.length > 0;
}
/** The same question about a conversation from elsewhere and what stays of it, where anything unclear means no. */
export function endsWaiting(messages: readonly Message[], before: readonly Message[]) {
  const reply = messages.at(-1);
  if (reply?.author !== "assistant" || hasPending(reply.parts)) return false;
  const earlier = [...before.flatMap(({ parts }) => parts), ...reply.parts.filter((part) => !isWaiting(part))];
  try {
    return waits(reply.parts, approvalIds(earlier));
  } catch {
    return false;
  }
}

/** Record a choice. The result is undefined if nothing waits for it, because the first choice counts. */
export function choose(parts: readonly ChatPart[], approvalId: string, approved: boolean): ChatPart[] | undefined {
  const tool = parts.find((part) => isWaiting(part) && part.approvalId === approvalId);
  if (!tool || choiceOn(tool as WaitingTool) !== undefined) return undefined;
  return parts.map((part) => (part === tool ? { ...part, [choice]: approved } : part));
}
export const undecided = (parts: readonly ChatPart[]) =>
  parts.some((part) => isWaiting(part) && choiceOn(part) === undefined);

/** Forget choices that were never sent. */
export const unchosen = (parts: readonly ChatPart[]): ChatPart[] =>
  parts.map((part) => {
    if (!isWaiting(part) || choiceOn(part) === undefined) return part;
    const { [choice]: _, ...rest } = part;
    return rest;
  });

/** Turn the choices on a reply into its next parts and into what the application is told. */
export function seal(parts: readonly ChatPart[], earlier: readonly ToolApproval[] = []) {
  const chosen = parts.filter(isWaiting).map((part): ToolApproval => {
    const { id, approvalId, name, input } = part;
    return { approvalId, id, name, ...(input === undefined ? {} : { input }), approved: choiceOn(part) === true };
  });
  return {
    // The library never runs a tool, so an approved one is in progress until the application says otherwise.
    parts: parts.map((part): ChatPart => {
      if (!isWaiting(part)) return part;
      const { [choice]: approved, ...rest } = part;
      return { ...rest, status: approved ? "pending" : "denied" };
    }),
    approvals: earlier.length
      ? earlier.map((before) => chosen.find(({ approvalId }) => approvalId === before.approvalId) ?? before)
      : chosen,
  };
}
/** Ask again for tools that were approved but never reported back. */
export const reopen = (parts: readonly ChatPart[], ids: readonly string[]) =>
  parts.map((part) =>
    part.type === "tool" && ids.includes(part.approvalId ?? "")
      ? ({ ...part, status: "awaiting" } as WaitingTool)
      : part,
  );
