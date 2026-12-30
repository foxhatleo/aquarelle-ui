import { Code } from "@aquarelle-ui/react";

export const defaults = { children: "survey.depth", block: false } as const;
export function Example(props: Partial<Parameters<typeof Code>[0]> = {}) {
  return <Code {...defaults} {...props} />;
}
