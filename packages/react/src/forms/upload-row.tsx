"use client";
import { useCallback, type RefObject } from "react";

import { ArrowClockwiseBold, FileBold, TrashBold, XBold } from "../icons/phosphor.js";
import { ToneIcon } from "../patterns/tone-icon.js";
import type { CompleteLabels } from "../provider/localization.js";
import { ActionIcon } from "../state/actions.js";
import { Progress } from "../state/progress.js";
import { isActive, outcome, type DescribeError } from "./upload-status.js";
import type { UploadActions, UploadItem } from "./uploads.js";

export interface UploadRowProps extends Pick<UploadActions, "onCancel" | "onRetry" | "onRemove"> {
  item: UploadItem;
  labels: CompleteLabels["uploadQueue"];
  describeError?: DescribeError | undefined;
  disabled: boolean;
  input: RefObject<HTMLInputElement | null>;
}
const look = { size: "input-xs", variant: "subtle", color: "neutral" } as const;
const tones = { complete: "success", failed: "danger" } as const;
export function UploadRow(props: UploadRowProps) {
  const { item, labels, describeError, disabled, onCancel, onRetry, onRemove, input } = props;
  const { id, file, status, progress } = item;
  const active = isActive(item);
  const { text, retryable } = outcome(item, labels, describeError);
  const action = active ? "cancel" : "retry";
  const names = {
    transfer: labels[`${action}File`](file.name, labels[action]),
    remove: labels.removeFile(file.name, labels.remove),
  };
  // React detaches this ref before removing the focused transfer action on completion.
  const retainFocus = useCallback(
    (node: HTMLButtonElement | null) => {
      if (!node) return;
      return () => {
        if (node === node.ownerDocument.activeElement) input.current?.focus();
      };
    },
    [input],
  );
  return (
    <li>
      <FileBold size="1.25rem" />
      <div className="aq-upload-details">
        <bdi>{file.name}</bdi>
        <div data-status={status}>
          {(status === "complete" || status === "failed") && <ToneIcon tone={tones[status]} />}
          <span>{text}</span>
          {/* Nothing arrived yet, or the transfer cannot tell. */}
          {status === "uploading" && <Progress aria-label={file.name} value={progress} indeterminate={!progress} />}
        </div>
      </div>
      {(active || retryable) && (
        <ActionIcon
          {...look}
          ref={retainFocus}
          disabled={disabled}
          aria-label={names.transfer}
          title={names.transfer}
          onClick={(event) => {
            if (event.detail > 1) return;
            if (active) onCancel(id);
            else onRetry(id);
          }}
        >
          {active ? <XBold /> : <ArrowClockwiseBold />}
        </ActionIcon>
      )}
      {onRemove && !active && (
        <ActionIcon
          {...look}
          disabled={disabled}
          aria-label={names.remove}
          title={names.remove}
          onClick={(event) => {
            // The next file moves under the pointer, so a double click would remove that one too.
            if (event.detail > 1) return;
            input.current?.focus();
            onRemove(id);
          }}
        >
          <TrashBold />
        </ActionIcon>
      )}
    </li>
  );
}
