import { ColorInput } from "@aquarelle-ui/react";

export const defaults = {
  label: "Map marker",
  placeholder: "Choose a color",
  format: "hex" as const,
};
export function Example(props: Parameters<typeof ColorInput>[0] = defaults) {
  return <ColorInput {...props} />;
}
