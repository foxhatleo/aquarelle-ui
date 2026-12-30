import { List } from "@aquarelle-ui/react";

export const defaults = { type: "ordered", spacing: "xs" } as const;
export function Example(props: Partial<Parameters<typeof List>[0]> = {}) {
  return (
    <List {...defaults} {...props}>
      <List.Item>Rinse the probe</List.Item>
      <List.Item>Record the depth</List.Item>
    </List>
  );
}
