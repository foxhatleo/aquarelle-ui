import { Divider } from "@aquarelle-ui/react";

export const defaults = { label: "Earlier visits", labelPosition: "center" } as const;
export function Example(props: Partial<Parameters<typeof Divider>[0]> = {}) {
  return <Divider {...defaults} {...props} />;
}
