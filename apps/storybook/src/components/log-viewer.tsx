import { LogViewer } from "@aquarelle-ui/react/code";

export const defaults = {
  filename: "survey.log",
  lines: [
    "Reading 14 rows",
    "Checking depths against the last recorded values for North Jetty, West Bank and East Pier before import",
    "14 rows accepted",
  ],
  limit: 200,
};
export function Example(props: Parameters<typeof LogViewer>[0] = defaults) {
  return <LogViewer {...props} />;
}
