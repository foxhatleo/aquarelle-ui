import type { Meta, StoryObj } from "@storybook/react-vite";

import { wrapLines } from "../catalog/interactions";
import { story } from "../catalog/playground";
import { Example, defaults } from "./diff-viewer";
export default {
  title: "Components/Code/DiffViewer",
  tags: ["autodocs"],
  parameters: {
    catalog: {
      name: "DiffViewer",
      Example,
      description: "Review additions and removals in a unified diff.",
      guidance:
        "Prefix each changed line with its sign so the change is readable without color. Supply the diff as text and identify the file. Set `lineNumbers` to show the lines of the old and the new file, which the hunk headers give.",
      alternatives: { CodeBlock: "there is only one version" },
      related: ["CodeBlock", "CodeTabs"],
    },
  },
} satisfies Meta;
export const Playground = { ...story("DiffViewer", Example, defaults, ["onWrapChange"]) } satisfies StoryObj;
export const Interaction = { ...Playground, tags: ["!dev"], play: wrapLines };
const patch = `--- a/schema.sql
+++ b/schema.sql
@@ -8,6 +8,7 @@
 CREATE TABLE reading (
   station text NOT NULL,
-  depth_cm integer,
+  depth_cm integer NOT NULL,
+  observer text,
   sampled_at timestamptz NOT NULL
 );
 
@@ -98,3 +99,2 @@
 CREATE INDEX reading_station ON reading (station);
-CREATE INDEX reading_depth ON reading (depth_cm);
 COMMIT;
`;
export const LineNumbers = {
  ...Playground,
  args: { ...Playground.args, filename: "schema.sql", source: patch, lineNumbers: true, highlightLines: [12] },
} satisfies StoryObj;
