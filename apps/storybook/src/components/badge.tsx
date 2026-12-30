import { Badge } from "@aquarelle-ui/react";

export const defaults = { children: "Reef", variant: "light" } as const;
export function Example(props: Partial<Parameters<typeof Badge<"div">>[0]> = {}) {
  return <Badge {...defaults} {...props} />;
}
