export type UploadStatus = "queued" | "uploading" | "complete" | "failed" | "cancelled";
export interface UploadItem {
  /** Unique within the queue. */
  id: string;
  /** The file as the reader chose it. */
  file: File;
  /** Where its transfer stands. */
  status: UploadStatus;
  /** From 0 to 100. */
  progress: number;
  /** Safe to show beside the file. Replace the file instead of retrying the same input. */
  validationError?: string;
  /** What the transfer rejected with. Never shown by itself. Cleared by a retry. */
  error?: unknown;
}
export type Upload = (
  file: File,
  options: {
    /** Aborts when the file is cancelled or removed or the queue is reset. Pass it to your network client. */
    signal: AbortSignal;
    /** Say how much has arrived, from 0 to 100. */
    report: (percent: number) => void;
  },
) => Promise<void>;
export interface UploadActions {
  /** The files of the queue, in the order they were added. */
  items: readonly UploadItem[];
  /**
   * Files were chosen or dropped. Check and add them. A drop can bring what the picker would not offer, so `refuse` then
   * gives the reason to show beside such a file, or undefined for the others. `useUploads` takes it into account.
   */
  onAdd: (files: File[], refuse?: (file: File) => string | undefined) => void;
  /** Stop a file that waits or transfers. */
  onCancel: (id: string) => void;
  /** Send a failed or cancelled file again. */
  onRetry: (id: string) => void;
  /** Take a file out of the queue. Without this function the files have no Remove button. */
  onRemove?: ((id: string) => void) | undefined;
  /** Empty the queue and stop its transfers. A form reset asks for this too. */
  onReset: () => void;
}
const defaultLimit = 3;

/** The files that the reader sees. Every change makes a new list and tells the listeners. */
function createList() {
  let items: readonly UploadItem[] = [];
  const listeners = new Set<() => void>();
  function publish(next: readonly UploadItem[]) {
    items = next;
    for (const notify of listeners) notify();
  }
  function update(id: string, status: UploadStatus, progress?: number, error?: unknown) {
    publish(items.map((row) => (row.id === id ? { ...row, status, progress: progress ?? row.progress, error } : row)));
  }
  return {
    publish,
    update,
    find: (id: string) => items.find((row) => row.id === id),
    getSnapshot: () => items,
    subscribe: (fn: () => void) => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
  };
}

/** The files that transfer or wait for a free place. */
function createTransfers({ find, update }: Pick<ReturnType<typeof createList>, "find" | "update">) {
  let limit = defaultLimit;
  const tasks = new Map<string, AbortController>();
  /** Files that wait for a free place, in the order they start. */
  const pending = new Map<string, Upload>();
  /** Start waiting files while there is a free place. */
  function pump() {
    for (const [id, upload] of pending) {
      if (tasks.size >= limit) return;
      pending.delete(id);
      const item = find(id);
      if (item) void start(item, upload);
    }
  }
  async function start({ id, file }: UploadItem, upload: Upload) {
    const task = new AbortController();
    tasks.set(id, task);
    let last = 0;
    update(id, "uploading", last);
    function report(n: number) {
      if (tasks.get(id) !== task || !Number.isFinite(n)) return;
      const percent = Math.max(0, Math.min(100, Math.round(n)));
      // A network client can report every few kilobytes. Only a change of the shown number renders the queue again.
      if (percent !== last) update(id, "uploading", (last = percent));
    }
    let status: UploadStatus = "complete";
    let error: unknown;
    try {
      await upload(file, { signal: task.signal, report });
    } catch (reason) {
      status = "failed";
      error = reason;
    }
    if (tasks.get(id) !== task) return;
    tasks.delete(id);
    update(id, status, status === "complete" ? 100 : undefined, error);
    pump();
  }
  return {
    pump,
    wait: (id: string, upload: Upload) => {
      pending.set(id, upload);
    },
    /** Forget files, so that nothing they still report counts. Publish the change before aborting what this returns. */
    release: (ids: readonly string[]) => {
      const running = ids.flatMap((id) => tasks.get(id) ?? []);
      const known = running.length > 0 || ids.some((id) => pending.has(id));
      for (const id of ids) {
        tasks.delete(id);
        pending.delete(id);
      }
      return { known, abort: () => running.forEach((task) => task.abort()) };
    },
    setLimit: (next: number) => {
      limit = next;
      pump();
    },
  };
}

export function createUploads() {
  let sequence = 0;
  const { publish, update, find, getSnapshot, subscribe } = createList();
  const { pump, wait, release, setLimit } = createTransfers({ find, update });
  return {
    getSnapshot,
    subscribe,
    add: (files: File[], upload: Upload, validate?: (file: File) => string | undefined) => {
      for (const file of files) {
        const item = { id: String(sequence++), file, progress: 0 };
        const validationError = validate?.(file);
        if (validationError) publish([...getSnapshot(), { ...item, status: "failed", validationError }]);
        else {
          wait(item.id, upload);
          publish([...getSnapshot(), { ...item, status: "queued" }]);
        }
      }
      pump();
    },
    remove: (id: string) => {
      const { abort } = release([id]);
      publish(getSnapshot().filter((row) => row.id !== id));
      abort();
      pump();
    },
    retry: (id: string, upload: Upload) => {
      const item = find(id);
      if (!item || item.validationError || (item.status !== "failed" && item.status !== "cancelled")) return;
      wait(id, upload);
      update(id, "queued", 0);
      pump();
    },
    /** How many files transfer at once. At least one, so that no file waits forever. */
    setLimit: (next = defaultLimit) => setLimit(next >= 1 ? next : 1),
    cancel: (id: string) => {
      const { known, abort } = release([id]);
      if (!known) return;
      update(id, "cancelled");
      abort();
      pump();
    },
    reset: () => {
      const { abort } = release(getSnapshot().map((row) => row.id));
      publish([]);
      abort();
    },
  };
}
