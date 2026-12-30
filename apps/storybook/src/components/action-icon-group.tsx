import { ActionIcon, ActionIconGroup } from "@aquarelle-ui/react";
import { MinusIcon, PlusIcon } from "@phosphor-icons/react";
import { useState } from "react";

export const defaults = {};
export function Example(props: Partial<Parameters<typeof ActionIconGroup>[0]> = {}) {
  const [zoom, setZoom] = useState(100);
  return (
    <div>
      <ActionIconGroup {...defaults} {...props}>
        <ActionIcon
          aria-label="Decrease zoom"
          aria-disabled={zoom <= 50}
          data-disabled={zoom <= 50}
          onClick={() => {
            if (zoom > 50) setZoom(zoom - 10);
          }}
        >
          <MinusIcon weight="bold" />
        </ActionIcon>
        <ActionIcon
          aria-label="Increase zoom"
          aria-disabled={zoom >= 200}
          data-disabled={zoom >= 200}
          onClick={() => {
            if (zoom < 200) setZoom(zoom + 10);
          }}
        >
          <PlusIcon weight="bold" />
        </ActionIcon>
      </ActionIconGroup>
      <output className="aq-tabular" style={{ display: "block", marginBlockStart: "var(--aq-space-sm)" }}>
        <bdi>Zoom {zoom}%</bdi>
      </output>
    </div>
  );
}
