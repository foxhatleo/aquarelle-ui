import { Tabs } from "@aquarelle-ui/react";

export const defaults = { defaultValue: "notes", loop: true };
export function Example(props: Partial<Parameters<typeof Tabs>[0]> = {}) {
  return (
    <Tabs {...defaults} {...props}>
      <Tabs.List aria-label="Collection">
        <Tabs.Tab value="notes">Notes</Tabs.Tab>
        <Tabs.Tab value="media">Photos</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="notes">
        <bdi>12 observations, 2 awaiting review.</bdi>
      </Tabs.Panel>
      <Tabs.Panel value="media">
        <bdi>No photographs uploaded.</bdi>
      </Tabs.Panel>
    </Tabs>
  );
}
