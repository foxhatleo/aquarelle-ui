"use client";
import { Group } from "@mantine/core";
import { useState } from "react";

import type { CompleteLabels } from "../provider/localization.js";
import { Button } from "../state/actions.js";
import type { DataTableProps } from "./table.js";

interface SelectionBarProps {
  chosen: readonly string[];
  matches: readonly string[] | undefined;
  /** Number of selected rows outside the page on screen. */
  hidden: number;
  /** False while the rows are pending or failed, when an action could apply to the wrong rows. */
  ready: boolean;
  labels: CompleteLabels["dataTable"];
  onSelect: (ids: readonly string[]) => void;
  onClear: () => void;
  /** Runs after the collection's own handler, also for focus in a dialog that `renderBulk` opens. */
  onFocusCapture: () => void;
  renderBulk: DataTableProps<never>["renderBulk"] | undefined;
}
const available = (yes: boolean) => ({ "aria-disabled": !yes, ...(yes ? {} : { "data-disabled": true }) });

// The count comes last, and both selection buttons stay even when they have nothing to do. A growing count, a new action
// or a different number of matches then moves neither under the pointer.
export function SelectionBar(props: SelectionBarProps) {
  const { chosen, matches, hidden, ready, labels, onSelect, onClear, onFocusCapture, renderBulk } = props;
  // A loading page may not know its matches. Keep the button with its last number rather than close the gap.
  const [settled, settle] = useState(matches?.length);
  if (ready && settled !== matches?.length) settle(matches?.length);
  const all = ready ? matches?.length : settled;
  const selected = new Set(chosen);
  const remaining = ready && !!matches?.some((id) => !selected.has(id));
  return (
    <Group
      gap="xs"
      align="baseline"
      className="aq-bulk"
      data-active={chosen.length > 0 || undefined}
      onFocusCapture={onFocusCapture}
    >
      <Group gap="xs" align="baseline">
        <Button
          size="xs"
          variant="subtle"
          {...available(chosen.length > 0)}
          onClick={() => {
            if (chosen.length) onClear();
          }}
        >
          {labels.clear}
        </Button>
        {all !== undefined && (
          <Button
            size="xs"
            variant="default"
            {...available(remaining)}
            onClick={() => {
              if (remaining && matches) onSelect(matches);
            }}
          >
            {labels.all(all)}
          </Button>
        )}
        {renderBulk && chosen.length > 0 && (
          <Group gap="xs" className="aq-bulk-actions" inert={!ready}>
            {renderBulk(chosen, onClear)}
          </Group>
        )}
      </Group>
      <output tabIndex={-1}>
        {chosen.length > 0 && <bdi>{labels.selected(chosen.length)}</bdi>}
        {hidden > 0 && (
          <span>
            {" "}
            (<bdi>{labels.hidden(hidden)}</bdi>)
          </span>
        )}
      </output>
    </Group>
  );
}
