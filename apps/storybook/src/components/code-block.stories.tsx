import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor } from "storybook/test";

import { wrapLines } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./code-block";
import { Example as LanguagesExample } from "./code-block-languages";
export default {
  title: "Components/Code/CodeBlock",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "CodeBlock",
      Example,
      description: "Present a source file in color, with optional line numbers and marked lines.",
      guidance:
        "Name the `language` to color the code. Its grammar loads when it is first needed, and code in any other language stays plain. Set `highlight` to `false` to keep one block plain, or pass `tokens` of your own whose text reproduces the source exactly. Copy uses the original source, including line breaks. Set `showWrapControl` to `false` for a short excerpt with fixed wrapping. Translate the toolbar once with the provider's `labels.codeBlock`.",
      alternatives: {
        Code: "it is one name within a sentence",
        CodeTabs: "the example has several files",
        DiffViewer: "readers compare an old and a new version",
        LogViewer: "the lines are output, not source",
      },
      related: ["Code", "CodeTabs", "DiffViewer"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("CodeBlock", Example, defaults, ["onWrapChange"]) } satisfies StoryObj;
const longLine =
  'const stations = ["North Jetty", "South Bank", "East Pier", "West Bank", "Harbor entrance", "Sandbar", "Tidal channel", "Seagrass meadow", "South breakwater"];';
export const Interaction = {
  ...Playground,
  tags: ["!dev"],
  args: { ...Playground.args, source: longLine },
  play: wrapLines,
};
export const Wrapped = {
  ...Playground,
  args: { ...Playground.args, defaultWrap: true, source: longLine },
};
/** Each language loads its grammar once, when a block first needs it. The code can be read and copied before that. */
export const Languages = {
  render: () => <LanguagesExample />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    const colored = () => canvasElement.querySelector('[data-syntax="keyword"]')?.textContent;
    await waitFor(() => expect(colored()).toBe("import"), { timeout: 5000 });
    await userEvent.selectOptions(canvas.getByLabelText("Language"), "Python");
    await waitFor(() => expect(colored()).toBe("from"), { timeout: 5000 });
  },
} satisfies StoryObj;
