import type { Meta, StoryObj } from "@storybook/react-vite";

import { Example } from "./examples/ownership";
import { Chapter } from "./reference";
import { exampleSource } from "./source";
export default { title: "Workflows/State ownership" } satisfies Meta;
export const Overview: StoryObj = {
  name: "State ownership",
  render: () => (
    <Chapter
      section="Workflows"
      measure="column"
      title="State ownership"
      description="A dialog manages its own visibility. A separate review step needs permission from the parent to advance."
      source={exampleSource("ownership")}
      hint="Press Continue before verifying the time. In the second step, clear Time verified to return to Check."
    >
      <div className="plate">
        <Example />
      </div>
    </Chapter>
  ),
};
