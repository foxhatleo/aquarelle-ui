import { Radio } from "@aquarelle-ui/react";

export const defaults = { label: "Coastal team", defaultChecked: false };
export function Example(props: Partial<Parameters<typeof Radio>[0]> = {}) {
  return <Radio {...defaults} {...props} />;
}
