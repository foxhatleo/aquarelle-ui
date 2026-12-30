import { DateField } from "@aquarelle-ui/react/forms";

export const defaults = { label: "Observation date", defaultValue: "2027-03-13" };
export function Example(props: Parameters<typeof DateField>[0] = defaults) {
  return <DateField {...props} />;
}
