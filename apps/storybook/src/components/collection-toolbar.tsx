import { CollectionToolbar } from "@aquarelle-ui/react/data";

export const defaults = { label: "Find stations", defaultSearch: "" };
export function Example(props: Parameters<typeof CollectionToolbar>[0] = defaults) {
  return <CollectionToolbar {...props} />;
}
