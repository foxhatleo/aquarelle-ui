import { NotificationQueue } from "@aquarelle-ui/react/feedback";

export const defaults = {
  defaultItems: [{ id: "save", message: "Field notes saved", tone: "success" as const }],
  label: "Survey updates",
  labels: { empty: "No more updates" },
};
export function Example(props: Parameters<typeof NotificationQueue>[0] = defaults) {
  return <NotificationQueue {...props} />;
}
