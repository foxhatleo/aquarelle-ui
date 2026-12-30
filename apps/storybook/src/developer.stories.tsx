import type { Meta, StoryObj } from "@storybook/react-vite";

import { Example } from "./examples/developer";
import { Chapter } from "./reference";
import { exampleSource } from "./source";
export default { title: "Workflows/Code and changes" } satisfies Meta;
export const Overview: StoryObj = {
  name: "Code and changes",
  render: () => (
    <Chapter
      section="Workflows"
      title="Code and changes"
      description="Inspect the data import, compare a correction and copy the exact file. The log shows the eight most recent entries."
      source={exampleSource("developer")}
      hint="Use the arrow keys to change files. The code is colored by its language, and can be read before that."
    >
      <div className="plate">
        <Example />
      </div>
    </Chapter>
  ),
};
