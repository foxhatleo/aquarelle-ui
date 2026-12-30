import { DiffViewer } from "@aquarelle-ui/react/code";

export const defaults = {
  filename: "depth.ts",
  source:
    "-const observation = { station: 'North Jetty', depth: 61, tide: 'falling', sampledAt: '06:00' };\n+const observation = { station: 'North Jetty', depth: 16, tide: 'falling', sampledAt: '06:00' };",
};
export function Example(props: Parameters<typeof DiffViewer>[0] = defaults) {
  return <DiffViewer {...props} />;
}
