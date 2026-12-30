import { Stack, Title } from "@aquarelle-ui/react";
import { CodeTabs, DiffViewer, LogViewer } from "@aquarelle-ui/react/code";
import { useState } from "react";

const source = String.raw`/** One row of survey.csv. */
export interface Reading {
  station: string;
  /** Metres. The file holds centimetres. */
  depth: number;
  observedAt: Date;
}

const columns = "station,latitude,longitude,depth_cm,observed_at";

/** Read a survey, or stop at the first row without a usable depth. */
export function readSurvey(csv: string): Reading[] {
  const [header, ...rows] = csv.trim().split("\n");
  if (header !== columns) throw new Error("Unexpected columns: " + header);

  return rows.map((row, index) => {
    const [station = "", , , depth, observedAt = ""] = row.split(",");
    const metres = Number(depth) / 100;
    if (!(metres > 0 && metres < 25)) {
      throw new Error("Check the depth in row " + (index + 2));
    }
    return { station, depth: metres, observedAt: new Date(observedAt) };
  });
}
`;

const survey = `station,latitude,longitude,depth_cm,observed_at
North Jetty,51.372,1.830,16,2027-03-16T06:00:00Z
East Pier,51.369,1.841,9,2027-03-16T07:05:00Z
Salt Marsh,51.361,1.822,9,2027-03-16T07:31:00Z
West Sound,51.377,1.809,12,2027-03-16T08:02:00Z
South Lock,51.358,1.836,21,2027-03-16T08:26:00Z
Old Harbour,51.366,1.848,26,2027-03-16T08:54:00Z
`;

const correction = `--- a/depth.ts
+++ b/depth.ts
@@ -2,5 +2,5 @@
 export interface Reading {
   station: string;
-  /** Metres. */
+  /** Metres. The file holds centimetres. */
   depth: number;
   observedAt: Date;
@@ -16,5 +16,5 @@
   return rows.map((row, index) => {
     const [station = "", , , depth, observedAt = ""] = row.split(",");
-    const metres = Number(depth);
+    const metres = Number(depth) / 100;
     if (!(metres > 0 && metres < 25)) {
       throw new Error("Check the depth in row " + (index + 2));
`;

const history = `11:14:02 Opened survey.csv
11:14:02 Found 6 rows
11:14:02 Read North Jetty, 16 m
11:14:02 Read East Pier, 9 m
11:14:02 Read Salt Marsh, 9 m
11:14:02 Read West Sound, 12 m
11:14:02 Read South Lock, 21 m
11:14:02 Row 7 is too deep: 26 m
11:14:02 Import stopped, nothing saved
11:31:40 Updated depth.ts
11:31:52 Opened survey.csv
11:31:52 Found 6 rows
11:31:52 Read North Jetty, 0.16 m
11:31:52 Read East Pier, 0.09 m
11:31:52 Read Salt Marsh, 0.09 m
11:31:52 Read West Sound, 0.12 m
11:31:52 Read South Lock, 0.21 m
11:31:52 Read Old Harbour, 0.26 m
11:31:53 Checked 6 depths
11:31:53 Saved 6 readings`.split("\n");

export function Example() {
  const [file, select] = useState("depth.ts");
  return (
    <Stack gap="lg">
      <Stack gap="xs">
        <Title order={2}>Import</Title>
        <CodeTabs
          label="Import files"
          value={file}
          onChange={select}
          files={[
            {
              filename: "depth.ts",
              language: "TypeScript",
              source,
              lineNumbers: true,
              wrap: true,
              showWrapControl: false,
            },
            // The import stopped at the marked row while it took the depth for metres.
            { filename: "survey.csv", language: "CSV", source: survey, highlightLines: [7] },
          ]}
        />
      </Stack>
      <Stack gap="xs">
        <Title order={2}>Correction</Title>
        <DiffViewer
          wrap
          showWrapControl={false}
          lineNumbers
          labels={{ copy: "Copy changes" }}
          filename="depth.ts"
          source={correction}
        />
      </Stack>
      <Stack gap="xs">
        <Title order={2}>Import history</Title>
        <LogViewer wrap showWrapControl={false} filename="survey.log" limit={8} lines={history} />
      </Stack>
    </Stack>
  );
}
