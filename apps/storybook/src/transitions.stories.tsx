import type { Meta, StoryObj } from "@storybook/react-vite";

import { Example } from "./examples/transitions";
import { Chapter } from "./reference";
import { exampleSource } from "./source";
export default { title: "Workflows/Transitions" } satisfies Meta;
export const Overview: StoryObj = {
  name: "Transitions",
  render: () => (
    <Chapter
      section="Workflows"
      title="Transitions"
      description="Choose a transition and open the sources. Staggering is optional. The system’s reduced motion setting takes priority."
      source={exampleSource("transitions")}
      hint="Use Reveal for content with an existing trigger. Disclosure adds the button, focus return and expanded state."
    >
      <div className="plate">
        <Example />
      </div>
    </Chapter>
  ),
};
