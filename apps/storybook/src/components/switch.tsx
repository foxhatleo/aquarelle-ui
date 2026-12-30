import { Switch } from "@aquarelle-ui/react";

export const defaults = { label: "Notify reviewers", defaultChecked: false };
export function Example(props: Partial<Parameters<typeof Switch>[0]> = {}) {
  return <Switch {...defaults} {...props} />;
}
