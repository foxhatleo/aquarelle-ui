import type { Meta, StoryObj } from "@storybook/react-vite";

import { Example } from "./examples/markdown";
import { Chapter } from "./reference";
import { exampleSource } from "./source";
export default { title: "Workflows/Formatted replies" } satisfies Meta;
export const Overview: StoryObj = {
  name: "Formatted replies",
  render: () => (
    <Chapter
      section="Workflows"
      measure="column"
      title="Formatted replies"
      description="Show the Markdown of a model as headings, lists, tables and code. Choose a reply, or send Markdown of your own to see it formatted."
      source={exampleSource("markdown")}
      hint="The parser is a dependency of this example, not of Aquarelle. HTML stays text, images become links and only web addresses open."
    >
      <div className="conversation-example">
        <Example />
      </div>
    </Chapter>
  ),
};
