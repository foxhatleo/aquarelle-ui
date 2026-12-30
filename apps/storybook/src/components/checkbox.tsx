import { Checkbox } from "@aquarelle-ui/react";

export const defaults = { label: "Include the original photographs", defaultChecked: true };
export function Example(props: Partial<Parameters<typeof Checkbox>[0]> = {}) {
  return <Checkbox {...defaults} {...props} />;
}
