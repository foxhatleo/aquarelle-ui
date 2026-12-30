import type { Meta, StoryObj } from "@storybook/react-vite";

import { pendingSave, save } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./save-bar";
export default {
  title: "Components/Forms/SaveBar",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "SaveBar",
      Example,
      description: "Pair submit and reset actions with feedback for the current form.",
      guidance:
        "Put the bar inside a form. Handle submission once, set `pending` while saving and announce the result in `status`. Set `statusTone` for a result such as a finished save.",
      related: ["FormSection", "ErrorSummary"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("SaveBar", Example, defaults, []) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: save };
export const Saved = {
  ...Playground,
  args: { ...Playground.args, disabled: true, status: "Changes saved", statusTone: "success" },
};
export const Pending = {
  ...Playground,
  args: { ...Playground.args, pending: true, status: "Saving…" },
  play: pendingSave,
};
