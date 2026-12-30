import { Select } from "@aquarelle-ui/react";

export const defaults = {
  label: "Starting point",
  placeholder: "Choose a station",
  data: ["North Jetty", "East Pier", "South Bank"],
  searchable: true,
  clearable: true,
  nothingFoundMessage: "No matching station",
};
export function Example(props: Partial<Parameters<typeof Select>[0]> = {}) {
  return <Select {...defaults} {...props} />;
}
