import { DateRange } from "@aquarelle-ui/react/forms";

export const defaults = { label: "Survey window", defaultValue: { start: "2027-03-13", end: "2027-03-15" } };
export function Example(props: Parameters<typeof DateRange>[0] = defaults) {
  return <DateRange {...props} />;
}
