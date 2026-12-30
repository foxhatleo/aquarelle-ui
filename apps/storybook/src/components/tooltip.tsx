import { ActionIcon, Group, Tooltip } from "@aquarelle-ui/react";
import { PlusIcon } from "@phosphor-icons/react";
import { useState } from "react";

export const defaults = { label: "Add station" };
export function Example(props: Partial<Parameters<typeof Tooltip>[0]> = {}) {
  const [stations, setStations] = useState(14);
  return (
    <Group gap="sm">
      <Tooltip {...defaults} {...props}>
        <ActionIcon aria-label="Add station" onClick={() => setStations(stations + 1)}>
          <PlusIcon weight="bold" />
        </ActionIcon>
      </Tooltip>
      <output>
        <bdi>{stations} stations in this survey</bdi>
      </output>
    </Group>
  );
}
