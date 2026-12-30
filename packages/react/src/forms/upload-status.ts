import { useState } from "react";

import type { CompleteLabels } from "../provider/localization.js";
import type { UploadItem } from "./uploads.js";

export type DescribeError = (
  error: unknown,
  file: File,
) =>
  | string
  | {
      /** What went wrong, shown beside the file. */
      message: string;
      /** Whether sending the same file again can help. Without that the file has no Retry button. */
      retryable: boolean;
    }
  | undefined;

export const isActive = ({ status }: UploadItem) => status === "queued" || status === "uploading";

/** What a row says about its file, and whether the same file is worth sending again. */
export function outcome(item: UploadItem, labels: CompleteLabels["uploadQueue"], describeError?: DescribeError) {
  const { file, status, error, validationError } = item;
  if (validationError) return { text: validationError, retryable: false };
  const reason = status === "failed" ? describeError?.(error, file) : undefined;
  const { message, retryable } = typeof reason === "object" ? reason : { message: reason, retryable: true };
  return { text: message || labels[status], retryable: retryable && status !== "complete" };
}

interface Announcements {
  items: readonly UploadItem[];
  /** Files with a result since the queue was last idle. */
  settled: readonly string[];
  lines: readonly string[];
  /** Give each announcement new elements, because an unchanged text is not announced again. */
  turn: number;
}
// More files than this get one sentence together. A folder would otherwise be read out file by file.
const most = 3;
function announce(
  last: Announcements,
  items: readonly UploadItem[],
  labels: CompleteLabels["uploadQueue"],
  describe?: DescribeError,
) {
  const before = new Map(last.items.map((item) => [item.id, item]));
  const changed = items.filter((item) => before.get(item.id)?.status !== item.status);
  const say = (item: UploadItem) => labels.fileStatus(item.file.name, outcome(item, labels, describe).text);

  // Problems are announced at once. Successes wait until the queue is idle, so that a batch is announced as one.
  const failed = changed.filter((item) => !isActive(item) && item.status !== "complete");
  const settled = [...last.settled, ...changed.filter((item) => !isActive(item)).map(({ id }) => id)];
  const idle = !items.some(isActive);
  const batch = idle ? items.filter(({ id }) => settled.includes(id)) : [];
  const complete = batch.filter(({ status }) => status === "complete");
  const lines = [
    ...(failed.length > most ? [labels.filesChanged(failed.length, failed.length)] : failed.map(say)),
    ...(complete.length > most
      ? [labels.filesChanged(batch.length, batch.length - complete.length)]
      : complete.map(say)),
  ];

  const next = { ...last, items, settled: idle ? [] : settled };
  if (lines.length) return { ...next, lines, turn: last.turn + 1 };
  // Someone who reads the page should not meet the result of a file that is gone or on its way again.
  const now = new Map(items.map((item) => [item.id, item]));
  const outdated = last.items.some((item) => {
    const same = now.get(item.id);
    return !same || (!isActive(item) && isActive(same));
  });
  return outdated ? { ...next, lines } : next;
}
/** The text of the queue's live region. Files that are there from the start are not news. */
export function useAnnouncements(
  items: readonly UploadItem[],
  labels: CompleteLabels["uploadQueue"],
  describeError?: DescribeError,
) {
  const [last, update] = useState<Announcements>({ items, settled: [], lines: [], turn: 0 });
  if (items !== last.items) update(announce(last, items, labels, describeError));
  return last;
}
