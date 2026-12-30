import { useId, useRef, useState, type ReactNode } from "react";

import {
  CheckCircleBold,
  ClockBold,
  ProhibitBold,
  QuestionBold,
  StopCircleBold,
  XCircleBold,
} from "../icons/phosphor.js";
import { Button } from "../state/actions.js";
import { choiceOn, type ToolPart } from "./approvals.js";
import type { Wording } from "./labels.js";
import { Details, Words } from "./text.js";

const icons: Record<ToolPart["status"], typeof ClockBold> = {
  success: CheckCircleBold,
  pending: ClockBold,
  failed: XCircleBold,
  stopped: StopCircleBold,
  awaiting: QuestionBold,
  denied: ProhibitBold,
};

/** The name of a tool with its details. `name` is the ID for the name of one whose status stands elsewhere. */
export function Tool({ part, labels, name }: { part: ToolPart; labels: Wording; name?: string }) {
  const quiet = part.status === "pending" || part.status === "success";
  const Icon = icons[part.status];
  const summary = (
    <span className="aq-tool" data-status={part.status}>
      <Icon size={16} />
      <bdi id={name}>{part.name}</bdi>
      {name === undefined && <span className={quiet ? "aq-unseen" : undefined}>{labels.tools[part.status]}</span>}
    </span>
  );
  if (!part.detail) return summary;
  if (part.status === "success") return <Details summary={summary} text={part.detail} />;
  return (
    <>
      {summary}
      <Words text={part.detail} />
    </>
  );
}

/** All of an input as text. Characters that hide or reorder others are spelled out, so it reads as it will run. */
function written(input: unknown) {
  let text: string | undefined;
  try {
    text = typeof input === "string" ? input : JSON.stringify(input, null, 2);
  } catch {
    // JSON has no words for a loop or a very large number.
  }
  // Two joiners belong to the spelling of Persian and of several Indian languages.
  return (text ?? String(input)).replace(
    /(?![\u200c\u200d])\p{Cf}/gu,
    (character) => `\\u{${character.codePointAt(0)!.toString(16)}}`,
  );
}

interface ApprovalProps {
  part: ToolPart;
  labels: Wording;
  onToolDecision: ((approvalId: string, approved: boolean) => void) | undefined;
}
/** A tool that the reader approves or denies. Afterwards it stays as a record of what was approved. */
export function Approval({ part, labels, onToolDecision }: ApprovalProps): ReactNode {
  const id = useId();
  const row = useRef<HTMLFieldSetElement>(null);
  const line = useRef<HTMLDivElement>(null);
  // A session of the application may take a moment to publish the choice.
  const [made, make] = useState<{ part: ToolPart; approved: boolean; size: number | undefined }>();
  const choice = choiceOn(part) ?? (made?.part === part ? made.approved : undefined);
  const asks = part.status === "awaiting" && choice === undefined && onToolDecision !== undefined;
  const { approve, deny } = labels;
  function decide(approved: boolean) {
    // The buttons leave. From here a held Enter or a second click reaches no other one.
    row.current?.focus({ preventScroll: true });
    // Long words can take two rows of buttons, so keep the height that they had.
    make({ part, approved, size: line.current?.offsetHeight });
    onToolDecision?.(part.approvalId!, approved);
  }
  return (
    <fieldset ref={row} className="aq-approval" tabIndex={-1} aria-labelledby={`${id}-name ${id}-state`}>
      <div>
        <Tool part={part} labels={labels} name={`${id}-name`} />
      </div>
      {part.input !== undefined && (
        <pre dir={typeof part.input === "string" ? "auto" : "ltr"}>{written(part.input)}</pre>
      )}
      <div ref={line} className="aq-chat-row" style={{ minBlockSize: made?.size }}>
        <span id={`${id}-state`} className={asks ? "aq-unseen" : undefined}>
          {choice ? labels.approved : labels.tools[choice === false ? "denied" : part.status]}
        </span>
        {asks && (
          <>
            <Button
              variant="default"
              size="xs"
              aria-label={labels.denyTool(part.name, deny)}
              onClick={() => decide(false)}
            >
              {deny}
            </Button>
            <Button
              variant="default"
              size="xs"
              aria-label={labels.approveTool(part.name, approve)}
              onClick={() => decide(true)}
            >
              {approve}
            </Button>
          </>
        )}
      </div>
    </fieldset>
  );
}
