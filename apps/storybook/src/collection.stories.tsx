import type { Meta, StoryObj } from "@storybook/react-vite";

import { Example } from "./examples/collection";
import { Chapter } from "./reference";
import { exampleSource } from "./source";
export default { title: "Workflows/Station records" } satisfies Meta;
const source = exampleSource("collection");
export const Overview: StoryObj = {
  name: "Station records",
  render: () => (
    <Chapter
      section="Workflows"
      title="Station records"
      description="Sort measurements and archive a batch. The header checkbox selects one page. Selecting every match takes a separate action."
      source={source}
      hint="Selection survives filters and page changes. Check how many selected rows are off this page before archiving. Each archived batch has its own Undo."
    >
      <div className="plate">
        <Example />
      </div>
    </Chapter>
  ),
};
export const RemoteQuery: StoryObj = {
  render: () => (
    <Chapter
      section="Workflows"
      title="Station records from a server"
      description="The server searches, sorts and returns one page at a time. The current rows stay in place until the next page arrives."
      source={source}
      hint="A search for one letter takes longer than the others. Keep typing, and only the newest answer appears."
    >
      <div className="plate">
        <Example source="remote" />
      </div>
    </Chapter>
  ),
};
export const ConnectionLost: StoryObj = {
  render: () => (
    <Chapter
      section="Workflows"
      title="Station records without a connection"
      description="The first request fails. The search field and the column headers stay, and the message offers another try."
      source={source}
      hint="Press Retry to load the rows."
    >
      <div className="plate">
        <Example source="offline" />
      </div>
    </Chapter>
  ),
};
