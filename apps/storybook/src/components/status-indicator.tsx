import { StatusIndicator } from "@aquarelle-ui/react";

export const defaults = { tone: "success", children: "Synced" } as const;
export function Example(props: Partial<Parameters<typeof StatusIndicator>[0]> = {}) {
  return <StatusIndicator {...defaults} {...props} />;
}
