import type { Meta, StoryObj } from "@storybook/react-vite";

import { Example } from "./examples/workspace";
import { Chapter } from "./reference";
import { exampleSource } from "./source";
export default { title: "Workflows/Field inbox" } satisfies Meta;
export const Overview: StoryObj = {
  name: "Field inbox",
  render: () => (
    <Chapter
      section="Workflows"
      title="Field inbox"
      description="Choose a folder, read a note and archive it when you are done. On narrow screens, use Back to list to return to the selected note."
      source={exampleSource("workspace")}
      hint="In split view, drag the divider, use arrow keys, or tap it and then tap its destination. Escape cancels. Outside text fields, Command or Control + K opens commands. F8 focuses a notice, then Tab reaches Undo."
    >
      <div className="plate">
        <Example />
      </div>
    </Chapter>
  ),
};
