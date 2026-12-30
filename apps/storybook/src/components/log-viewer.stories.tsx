import type { Meta, StoryObj } from "@storybook/react-vite";

import { wrapLines } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./log-viewer";
export default {
  title: "Components/Code/LogViewer",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "LogViewer",
      Example,
      description: "Show a bounded history of plain text events.",
      guidance:
        "Set a limit for long logs. Only the visible lines are copied. Translate its words once with the provider's `labels.logViewer`, or for one log with `labels`. Remove sensitive data before displaying logs.",
      alternatives: { CodeBlock: "the lines are source code", ScrollRegion: "the content has its own layout" },
      related: ["CodeBlock", "ScrollRegion"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("LogViewer", Example, defaults, ["onWrapChange"]) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: wrapLines };
export const Tail = { ...Playground, args: { ...Playground.args, limit: 2 } };

export const LongHistory = {
  ...Playground,
  args: {
    ...Playground.args,
    lines: Array.from({ length: 500 }, (_, index) => "Checked station " + (index + 1)),
    limit: 12,
    lineNumbers: true,
  },
};
