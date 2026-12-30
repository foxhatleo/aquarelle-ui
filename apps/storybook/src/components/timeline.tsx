import { Timeline } from "@aquarelle-ui/react";

export const defaults = { active: 1 };
export function Example(props: Partial<Parameters<typeof Timeline>[0]> = {}) {
  return (
    <Timeline {...defaults} {...props}>
      <Timeline.Item title="Collected">19 June</Timeline.Item>
      <Timeline.Item title="Reviewed">21 June</Timeline.Item>
      <Timeline.Item title="Published">Planned for 24 June</Timeline.Item>
    </Timeline>
  );
}
