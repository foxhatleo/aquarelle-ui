import { Accordion } from "@aquarelle-ui/react";

export const defaults = { defaultValue: "depth" };
export function Example(props: Partial<Parameters<typeof Accordion>[0]> = {}) {
  return (
    <Accordion {...defaults} {...props}>
      <Accordion.Item value="depth">
        <Accordion.Control>Depth</Accordion.Control>
        <Accordion.Panel>
          <bdi>16 cm</bdi>
        </Accordion.Panel>
      </Accordion.Item>
      <Accordion.Item value="date">
        <Accordion.Control>Date</Accordion.Control>
        <Accordion.Panel>
          <bdi>21 June</bdi>
        </Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  );
}
