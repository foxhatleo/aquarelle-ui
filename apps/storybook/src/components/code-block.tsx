import { CodeBlock } from "@aquarelle-ui/react/code";

export const defaults = {
  filename: "depth.ts",
  language: "TypeScript",
  source: 'const depth = 16;\nconsole.log("North Jetty depth (cm)", depth);',
  lineNumbers: true,
  highlightLines: [2],
};
export function Example(props: Parameters<typeof CodeBlock>[0] = defaults) {
  return <CodeBlock {...props} />;
}
