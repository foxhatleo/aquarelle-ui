import { SegmentedControl } from "@aquarelle-ui/react";

export const defaults = { data: ["Map", "List", "Log"], "aria-label": "Display mode" };
export function Example(props: Partial<Parameters<typeof SegmentedControl>[0]> = {}) {
  return <SegmentedControl {...defaults} {...props} />;
}
