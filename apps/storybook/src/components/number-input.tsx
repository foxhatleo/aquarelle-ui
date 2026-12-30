import { NumberInput } from "@aquarelle-ui/react";

export const defaults = { label: "Depth (cm)", min: 0, max: 500, defaultValue: 32, hideControls: true };
export function Example(props: Partial<Parameters<typeof NumberInput>[0]> = {}) {
  return <NumberInput {...defaults} {...props} />;
}
