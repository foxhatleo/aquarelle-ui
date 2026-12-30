import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { Example } from "./examples/settings-flow";
import { Chapter } from "./reference";
import { exampleSource } from "./source";
export default { title: "Workflows/Survey settings" } satisfies Meta;
export const Overview: StoryObj = {
  name: "Survey settings",
  render: () => (
    <Chapter
      section="Workflows"
      measure="column"
      title="Survey settings"
      description="Schedule a survey, choose a station and attach field notes. The simulated upload stays in this browser."
      source={exampleSource("settings-flow")}
      hint="Save without a name to test the summary links. Cancel a transfer to retry it or remove just one file. Discard changes returns to the last save, and asks first when files would be lost."
    >
      <div className="plate">
        <Example />
      </div>
    </Chapter>
  ),
};

/** Rejects the first save and stores the next one. */
function RejectedSave() {
  const [send] = useState(() => {
    let attempts = 0;
    return async () => {
      await new Promise((resolve) => setTimeout(resolve, 600));
      if (!attempts++) throw new Error("The server did not answer.");
    };
  });
  return <Example send={send} />;
}
export const SaveFailed: StoryObj = {
  render: () => (
    <Chapter
      section="Workflows"
      measure="column"
      title="A rejected save"
      description="The first save fails. The form keeps every edit and file, says so beside the buttons and lets the reader try again."
      source={exampleSource("settings-flow")}
      hint="Enter a name, attach a file and save. The second attempt succeeds."
    >
      <div className="plate">
        <RejectedSave />
      </div>
    </Chapter>
  ),
};
