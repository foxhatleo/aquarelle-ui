import { Chip } from "@aquarelle-ui/react";

export const defaults = { children: "Sand" };
export function Example(props: Partial<Parameters<typeof Chip>[0]> = {}) {
  return <Chip {...defaults} {...props} />;
}
