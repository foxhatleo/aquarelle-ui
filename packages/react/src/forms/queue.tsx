"use client";
import { Input, VisuallyHidden } from "@mantine/core";
import { useEffect, useId, useInsertionEffect, useState, useRef, type ReactNode } from "react";

import { Button } from "../state/actions.js";
import { useDispose } from "../state/dispose.js";
import { useFileDrop } from "../state/file-drop.js";
import { headedBy, rootProps, splitAria, type RootProps } from "../state/root.js";
import { useStore } from "../state/store.js";
import { idList } from "./constraint.js";
import { useFormLabels, type UploadLabels } from "./labels.js";
import { useFormReset } from "./reset.js";
import { UploadRow } from "./upload-row.js";
import { isActive, useAnnouncements, type DescribeError } from "./upload-status.js";
import { createUploads, type Upload, type UploadActions, type UploadItem } from "./uploads.js";

type ValidateFile = (file: File) => string | undefined;
interface Limits {
  /**
   * How many files transfer at once. The others wait in the order they were added. Pass `Infinity` to start every file
   * immediately.
   * @default 3
   */
  concurrency?: number | undefined;
}
type Listener = ((items: readonly UploadItem[]) => void) | undefined;
export function useUploads(
  upload: Upload,
  validate?: ValidateFile,
  { concurrency }: Limits = {},
): UploadActions & { onRemove: (id: string) => void } {
  return useQueue(upload, validate, concurrency);
}
function useQueue(
  upload: Upload,
  validate: ValidateFile | undefined,
  concurrency: number | undefined,
  onItemsChange?: Listener,
): ReturnType<typeof useUploads> {
  const [queue] = useState(createUploads);
  const listener = useRef<Listener>(undefined);
  // Ordinary effects do not run while a tab hides the queue, but its files still finish there.
  useInsertionEffect(() => {
    listener.current = onItemsChange;
  });
  useInsertionEffect(() => queue.subscribe(() => listener.current?.(queue.getSnapshot())), [queue]);
  const items = useStore(queue);
  useDispose(queue.reset);
  useEffect(() => queue.setLimit(concurrency), [queue, concurrency]);
  return {
    items,
    onAdd: (files, refuse) => queue.add(files, upload, (file) => refuse?.(file) ?? validate?.(file)),
    onRetry: (id) => queue.retry(id, upload),
    onCancel: queue.cancel,
    onRemove: queue.remove,
    onReset: queue.reset,
  };
}
interface Options {
  /** The name of the field, above the file picker. */
  label: string;
  /**
   * Which files the picker offers, as in the `accept` attribute. A dropped file has to match too. Name extensions as well
   * as types, because systems disagree on the type of a file such as a CSV. Check the files again with `validate`.
   */
  accept?: string | undefined;
  /** The ID of the file picker, where an error link leads. */
  id?: string | undefined;
  /** Help below the label. */
  description?: ReactNode;
  /** What to correct. It marks the picker as invalid. */
  error?: string | undefined;
  /**
   * Mark the field and let the browser hold back a form without a file. Files that wait, transfer or are complete
   * count. Failed, rejected and cancelled files do not.
   * @default false
   */
  required?: boolean | undefined;
  /**
   * Disable the picker and the actions of every file. Transfers that already run continue.
   * @default false
   */
  disabled?: boolean | undefined;
  /** Replace the provider's labels for this queue. */
  labels?: UploadLabels | undefined;
  /**
   * Explain a rejected transfer in words that are safe to show. Return an object with `retryable: false` to hide Retry
   * when the same file cannot succeed, or undefined for the general message. Without this function the error goes to the
   * console.
   */
  describeError?: DescribeError | undefined;
}
type Managed = Options &
  Limits & {
    /** Send one file. Report its progress, stop when the signal aborts and reject when it fails. */
    upload: Upload;
    /** Return a message to reject a file before its transfer, or undefined to accept it. */
    validate?: ValidateFile | undefined;
    /** Hear about every change of the files, including their progress. Unmounting ends the queue without a call. */
    onItemsChange?: ((items: readonly UploadItem[]) => void) | undefined;
  } & Partial<Record<keyof UploadActions, never>>;
type External = Options &
  UploadActions & { upload?: never; validate?: never; concurrency?: never; onItemsChange?: never };
/** ARIA attributes go to the file picker. The rest goes to the outer element. */
export type UploadQueueProps = (Managed | External) & RootProps<HTMLDivElement>;

/** Without `describeError` a failure would show only the general message, so leave its reason in the console. */
function useErrorLog(items: readonly UploadItem[], silent: boolean) {
  const logged = useRef<readonly unknown[]>([]);
  useEffect(() => {
    if (silent) return;
    const errors = items.flatMap(({ error }) => (error === undefined ? [] : [error]));
    for (const error of errors)
      if (!logged.current.includes(error)) console.error("UploadQueue: an upload failed.", error);
    logged.current = errors;
  }, [items, silent]);
}
function Queue(props: External & RootProps<HTMLDivElement>) {
  const {
    items,
    onAdd,
    onReset,
    onCancel,
    onRetry,
    onRemove,
    label,
    accept,
    labels: own,
    describeError,
    ...rest
  } = props;
  const { id: fieldId, description, error, required = false, disabled = false, ...attributes } = rest;
  const [aria, root] = splitAria(attributes);
  const input = useRef<HTMLInputElement>(null);
  const generated = useId();
  const pickerId = fieldId ?? generated;
  const labels = useFormLabels("uploadQueue", own);
  useFormReset(input, onReset);
  useErrorLog(items, !!describeError);
  const { lines, turn } = useAnnouncements(items, labels, describeError);
  const { over, area } = useFileDrop({
    accept,
    isEnabled: () => !input.current?.matches(":disabled"),
    onDrop: ({ files, refused }) => onAdd(files, (file) => (refused.includes(file) ? labels.wrongType : undefined)),
  });
  return (
    <div {...rootProps("aq-uploads", root)} {...area} data-over={over || undefined}>
      <Input.Wrapper id={pickerId} required={required} description={description} error={error} label={label}>
        <div className="aq-upload-area">
          <div className="aq-upload-picker">
            <span id={pickerId + "-action"}>{labels.add}</span>
            <input
              ref={input}
              id={pickerId}
              aria-invalid={!!error}
              {...headedBy(pickerId + "-label " + pickerId + "-action", aria)}
              aria-describedby={idList(
                aria["aria-describedby"],
                !!error && pickerId + "-error",
                !!description && pickerId + "-description",
              )}
              // The picker never keeps its files, so its own rule can only ask for the first one.
              required={required && !items.some((item) => isActive(item) || item.status === "complete")}
              disabled={disabled}
              type="file"
              multiple
              accept={accept}
              onChange={(e) => {
                const files = Array.from(e.currentTarget.files ?? []);
                e.currentTarget.value = "";
                if (files.length) onAdd(files);
              }}
            />
          </div>
          <span aria-hidden="true">{labels.drop}</span>
          {items.length > 0 && (
            <Button
              // Its label ends where the icons of the files do.
              size="compact-sm"
              variant="subtle"
              disabled={disabled}
              aria-describedby={pickerId + "-label"}
              onClick={() => {
                input.current?.focus();
                onReset();
              }}
            >
              {labels.reset}
            </Button>
          )}
        </div>
      </Input.Wrapper>
      {items.length > 0 && (
        <ul aria-labelledby={pickerId + "-label"}>
          {items.map((item) => (
            <UploadRow
              key={item.id}
              item={item}
              input={input}
              labels={labels}
              describeError={describeError}
              disabled={disabled}
              onCancel={onCancel}
              onRetry={onRetry}
              onRemove={onRemove}
            />
          ))}
        </ul>
      )}
      {/* Screen readers announce changes to a region that already exists, so this one waits for the first file. */}
      <VisuallyHidden component="output">
        {lines.map((line, i) => (
          <span key={`${turn}-${i}`} style={{ display: "block" }}>
            {line}
          </span>
        ))}
      </VisuallyHidden>
    </div>
  );
}
function Local({ upload, validate, concurrency, onItemsChange, ...options }: Managed & RootProps<HTMLDivElement>) {
  const actions = useQueue(upload, validate, concurrency, onItemsChange);
  return <Queue {...options} {...actions} />;
}
export function UploadQueue(props: UploadQueueProps) {
  return props.upload ? <Local {...props} /> : <Queue {...props} />;
}
