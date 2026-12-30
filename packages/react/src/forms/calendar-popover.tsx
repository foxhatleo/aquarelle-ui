"use client";
import { useMounted } from "@mantine/hooks";
import { useLayoutEffect, type RefObject } from "react";

import { Popover } from "../state/popover.js";
import { Calendar, type CalendarProps } from "./calendar.js";
import { idList } from "./constraint.js";

/** Tie the panel to an element that was on the page before it. */
function Anchor({ ref, to }: { ref?: (element: HTMLElement | null) => void; to: RefObject<HTMLElement | null> }) {
  useLayoutEffect(() => {
    ref?.(to.current);
    return () => ref?.(null);
  }, [ref, to]);
  return null;
}

export interface CalendarPopoverProps extends CalendarProps {
  /** The panel adds `-dropdown`. */
  id: string;
  opened: boolean;
  onClose: () => void;
  /** The field, where the panel hangs. A press there does not close it. */
  field: RefObject<HTMLElement | null>;
  labelledBy: string[];
}
/** The calendar in a panel. A page loads this file, with everything that places a panel, once a calendar opens. */
export function CalendarPopover({ id, opened, onClose, field, labelledBy, ...calendar }: CalendarPopoverProps) {
  // The popover notes which control had the focus when it changes from closed to open.
  const mounted = useMounted();
  return (
    <Popover
      id={id}
      opened={opened && mounted}
      onChange={(next) => !next && onClose()}
      position="bottom-start"
      withRoles={false}
      trapFocus
    >
      <Popover.Target>
        <Anchor to={field} />
      </Popover.Target>
      <Popover.Dropdown
        className="aq-calendar-panel"
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- Popover renders the element.
        role="dialog"
        id={id + "-dropdown"}
        tabIndex={-1}
        aria-labelledby={idList(...labelledBy)}
        aria-describedby={calendar.statusId}
      >
        <Calendar {...calendar} />
      </Popover.Dropdown>
    </Popover>
  );
}
