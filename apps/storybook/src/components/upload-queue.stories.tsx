import type { Meta, StoryObj } from "@storybook/react-vite";

import { choice } from "../catalog/controls";
import { dropFiles, upload, rejectUpload, retryUpload } from "../catalog/file-interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./upload-queue";
export default {
  title: "Components/Forms/UploadQueue",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "UploadQueue",
      Example,
      description: "Track transfers and allow a failed upload to be retried.",
      guidance:
        "Explain failures with `describeError`. Label the picker with what people should add, and describe the accepted formats. Dropped files that do not match `accept` are listed with that reason. The queue holds the files only in memory and cancels its transfers when it unmounts, so call `useUploads` further up to keep them. Check every file again on the server.",
      tryIt:
        "Add a text file, or drop one anywhere on the queue. An empty file has to be replaced. Retry a failed transfer, remove a single file or clear all of them.",
      alternatives: { FileInput: "the files wait until the form is submitted" },
      related: ["FileInput", "Progress"],
    },
  },
} satisfies Meta;
function sampleItems({ items, ...props }: Record<string, unknown>) {
  const files = (...names: string[]) => names.map((name) => new File(["notes"], name));
  if (items === "Uploading") {
    const [known, unknown, next] = files("survey.csv", "tide-log.csv", "photos.csv");
    const rows = [
      { id: "known", file: known, status: "uploading", progress: 60 },
      { id: "unknown", file: unknown, status: "uploading", progress: 0 },
      { id: "next", file: next, status: "queued", progress: 0 },
    ];
    return { ...props, items: rows, key: items };
  }
  if (items !== "Completed" && items !== "Failed") return props;
  const [file] = files("survey.csv");
  const state = items === "Completed" ? { status: "complete", progress: 100 } : { status: "failed", progress: 0 };
  return { ...props, items: [{ id: "sample", file, ...state }], key: items };
}
export const Playground = {
  ...story("UploadQueue", Example, defaults, [], {
    controls: { items: choice(["Local queue", "Uploading", "Completed", "Failed"]) },
    adapt: sampleItems,
  }),
} satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: upload };

export const Uploading = { ...Playground, args: { ...Playground.args, items: "Uploading" } };
export const Recovery = { ...Playground, args: { ...Playground.args, items: "Failed" }, play: retryUpload };
export const Rejected = { ...Playground, play: rejectUpload };
export const Dropped = { ...Playground, play: dropFiles };
export const Required = {
  ...Playground,
  args: { ...Playground.args, required: true, description: "Text or CSV files up to 1 MB." },
};
export const Disabled = { ...Playground, args: { ...Playground.args, items: "Completed", disabled: true } };
