import type { Meta, StoryObj } from "@storybook/react-vite";

import { Example } from "./examples/conversation";
import { Chapter } from "./reference";
import { exampleSource } from "./source";
export default { title: "Workflows/AI conversation" } satisfies Meta;
export const Overview: StoryObj = {
  name: "AI conversation",
  render: () => (
    <Chapter
      section="Workflows"
      measure="column"
      title="AI conversation"
      description="Ask about July readings, attach a file, edit a question or approve a change."
      source={exampleSource("conversation")}
      hint="Atlas and Atlas Mini simulate local replies. Retry uses the original settings. Files and requests stay in your browser."
    >
      <div className="conversation-example">
        <Example />
      </div>
    </Chapter>
  ),
};
