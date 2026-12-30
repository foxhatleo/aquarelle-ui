import { Burger } from "@aquarelle-ui/react";
export const defaults = { "aria-label": "Survey navigation", defaultOpened: false };
export function Example(props: Parameters<typeof Burger>[0] = defaults) {
  return <Burger {...props} />;
}
