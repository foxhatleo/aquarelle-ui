import { Autocomplete } from "@aquarelle-ui/react";

export const defaults = {
  label: "Last sighting",
  placeholder: "Type a station",
  description: "Pick a suggestion or enter another location.",
  data: ["North Jetty", "East Pier", "South Bank"],
};
export function Example(props: Partial<Parameters<typeof Autocomplete>[0]> = {}) {
  return <Autocomplete {...defaults} {...props} />;
}
