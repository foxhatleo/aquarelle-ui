import { MultiSelect } from "@aquarelle-ui/react";

export const defaults = {
  label: "Stops",
  data: ["North Jetty", "East Pier", "South Bank"],
  defaultValue: ["East Pier"],
  clearable: true,
};
export function Example(props: Partial<Parameters<typeof MultiSelect>[0]> = {}) {
  return <MultiSelect {...defaults} {...props} />;
}
