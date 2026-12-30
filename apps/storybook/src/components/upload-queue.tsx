import { UploadQueue, useUploads, type Upload } from "@aquarelle-ui/react/forms";
import { useState } from "react";
export const defaults = { label: "Field notes", accept: ".txt,.csv" };
const limit = 1_000_000;
class TooLarge extends Error {}
const transfer: Upload = async (file, { signal, report }) => {
  signal.throwIfAborted();
  if (file.size > limit) throw new TooLarge();
  report(100);
};
type Actions = ReturnType<typeof useUploads>;
export function Example(props: { label: string; accept?: string } & Partial<Actions> = defaults) {
  const actions = useUploads(transfer, (file) =>
    file.size ? undefined : "Empty file. Remove it and choose another file.",
  );
  const [sample, setSample] = useState(props.items);
  return (
    <UploadQueue
      describeError={(error) =>
        error instanceof TooLarge
          ? { message: "The file is over 1 MB. Remove it and add a smaller one.", retryable: false }
          : undefined
      }
      {...actions}
      {...props}
      items={sample ?? actions.items}
      onAdd={(files, refuse) => {
        props.onAdd?.(files, refuse);
        setSample(undefined);
        actions.onAdd(files, refuse);
      }}
      onRetry={(id: string) => {
        props.onRetry?.(id);
        if (sample) {
          setSample(sample.map((row) => (row.id === id ? { ...row, status: "complete", progress: 100 } : row)));
        } else actions.onRetry(id);
      }}
      onCancel={(id: string) => {
        props.onCancel?.(id);
        if (sample) setSample(sample.map((row) => (row.id === id ? { ...row, status: "cancelled" } : row)));
        else actions.onCancel(id);
      }}
      onRemove={(id) => {
        props.onRemove?.(id);
        if (sample) setSample(sample.filter((item) => item.id !== id));
        else actions.onRemove(id);
      }}
      onReset={() => {
        props.onReset?.();
        setSample(undefined);
        actions.onReset();
      }}
    />
  );
}
