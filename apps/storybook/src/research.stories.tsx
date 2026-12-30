import type { Meta, StoryObj } from "@storybook/react-vite";

import { Example } from "./examples/research";
import { Chapter } from "./reference";
import { exampleSource } from "./source";
export default { title: "Workflows/Research workspace" } satisfies Meta;
export const Overview: StoryObj = {
  name: "Research workspace",
  render: () => (
    <Chapter
      section="Workflows"
      measure="column"
      title="Research workspace"
      description="Trace a tide reading back to the original log, question the transcription and apply a correction."
      source={exampleSource("research")}
      hint="The local assistant can look up a time or explain the correction. Apply the correction to update the draft, and undo it with the same button."
    >
      <div className="plate">
        <Example />
      </div>
    </Chapter>
  ),
};
