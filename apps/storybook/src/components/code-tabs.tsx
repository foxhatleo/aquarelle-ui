import { CodeTabs } from "@aquarelle-ui/react/code";

export const defaults = {
  label: "Survey files",
  files: [
    { filename: "depth.ts", language: "TypeScript", source: "export const depth = 16;" },
    { filename: "survey.csv", source: "station,depth\nEast Pier,9" },
  ],
};
export function Example(props: Parameters<typeof CodeTabs>[0] = defaults) {
  return <CodeTabs {...props} />;
}
