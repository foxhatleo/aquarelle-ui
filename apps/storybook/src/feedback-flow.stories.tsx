import type { Meta, StoryObj } from "@storybook/react-vite";

import { Example } from "./examples/feedback-flow";
import { Chapter } from "./reference";
import { exampleSource } from "./source";
export default { title: "Workflows/Motion and feedback" } satisfies Meta;
export const Overview: StoryObj = {
  name: "Motion and feedback",
  render: () => (
    <Chapter
      section="Workflows"
      title="Motion and feedback"
      description="Review the sources, then move a field note to the archive. Undo brings it back. Only deleting it for good asks first."
      source={exampleSource("feedback-flow")}
      hint="Archive the note to see Undo and Delete permanently. Motion follows the system preference. Dismissal and focus changes work even when transitions are interrupted."
    >
      <div className="plate">
        <Example />
      </div>
    </Chapter>
  ),
};
const deleteSlowly = () => new Promise<void>((resolve) => setTimeout(resolve, 7000));
export const SlowDeletion: StoryObj = {
  render: () => (
    <Chapter
      section="Workflows"
      title="A slow deletion"
      description="The server takes seven seconds. After five, the dialog can be hidden while the deletion goes on."
      source={exampleSource("feedback-flow")}
      hint="Archive the note, then delete it permanently. Restore note stays disabled until the deletion ends. Delete permanently opens the hidden dialog again."
    >
      <div className="plate">
        <Example onDelete={deleteSlowly} />
      </div>
    </Chapter>
  ),
};
