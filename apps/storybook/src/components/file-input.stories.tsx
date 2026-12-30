import type { Meta, StoryObj } from "@storybook/react-vite";

import { choice } from "../catalog/controls";
import { chooseFile, dropFile, manyFiles } from "../catalog/file-interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./file-input";

export default {
  title: "Components/Inputs/FileInput",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "FileInput",
      Example,

      description: "Select a local file and let people review the filename before submission.",
      guidance:
        "Describe the accepted formats in text. A single choice returns a File or null, and `multiple` returns a list. Clear the selection before you switch modes. People can also drop files on the field. Those that do not match `accept` stay out, and the field says so. Name extensions in `accept`, because systems disagree on the type of a file such as a CSV. Check every file again on the server.",
      tryIt: "Drop a text or CSV file on the field, then one of another kind.",
      alternatives: {
        FileButton: "a button starts an import or adds an attachment",
        UploadQueue: "files upload at once and people follow the progress",
      },
      related: ["UploadQueue", "TextInput"],
    },
  },
} satisfies Meta;
// A file cannot be typed into an editor, so offer samples. The native picker stays in charge of the value.
const samples = ["Empty", "Survey notes", "Depth log"];
function sampleFiles({ value, defaultValue, ...props }: Record<string, unknown>) {
  const sample = value ?? defaultValue;
  if (typeof sample !== "string") return props;
  const files = sample === "Empty" ? [] : [new File(["sample"], sample + ".txt", { type: "text/plain" })];
  return { ...props, defaultValue: props.multiple ? files : (files[0] ?? null), key: sample };
}
export const Playground = {
  ...story("FileInput", Example, defaults, ["onChange"], {
    controls: { value: choice(samples), defaultValue: choice(samples) },
    adapt: sampleFiles,
  }),
} satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: chooseFile };
export const Dropped = { ...Playground, play: dropFile };
export const Multiple = { ...Playground, args: { ...Playground.args, multiple: true } };
export const Invalid = { ...Playground, args: { ...Playground.args, error: "Choose a CSV or text file." } };

export const ClearMultiple = { ...Multiple, tags: ["!dev"], play: manyFiles };
