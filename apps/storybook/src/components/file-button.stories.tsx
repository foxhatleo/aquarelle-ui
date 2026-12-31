import { ActionIcon, type FileButtonProps } from "@aquarelle-ui/react";
import { PlusIcon } from "@phosphor-icons/react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { pickFile } from "../catalog/file-interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./file-button";

export default {
  title: "Components/Actions/FileButton",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "FileButton",
      Example,
      description: "Open the file picker from a button and use the selection right away.",
      guidance:
        "Spread the trigger props onto a Button or an ActionIcon with an accessible name. Show the result of the action beside it. The picker clears before calling `onPick`, so people can choose the same file again. Cancelling leaves the previous result alone. The `accept` hint helps people find files. Check each file before using it.",
      tryIt: "Choose a CSV or text file, then choose the same file again.",
      alternatives: {
        FileInput: "people review the selection before sending a form",
        UploadQueue: "people track a transfer or try it again",
      },
      related: ["Button", "ActionIcon", "FileInput"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("FileButton", Example, defaults, ["onPick"]) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: pickFile };
export const Disabled = { ...Playground, args: { ...Playground.args, disabled: true } };
export const Multiple = {
  ...story(
    "FileButton",
    (props: Partial<FileButtonProps<boolean>>) => (
      <Example
        {...props}
        renderTrigger={(trigger) => (
          <ActionIcon {...trigger} aria-label="Attach files">
            <PlusIcon aria-hidden />
          </ActionIcon>
        )}
      />
    ),
    { ...defaults, multiple: true },
    ["onPick"],
  ),
};
