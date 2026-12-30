"use client";
import { OptionalPortal } from "@mantine/core";
import { useMergedRef } from "@mantine/hooks";
import {
  useState,
  useImperativeHandle,
  type Ref,
  useEffect,
  useRef,
  type ReactNode,
  type SyntheticEvent,
  type UIEvent,
} from "react";

import type { StatusIndicatorProps } from "../patterns/status-indicator.js";
import { useLabels } from "../provider/localization.js";
import { useElevationAbove } from "../state/layers.js";
import { type Ownership } from "../state/model.js";
import { rootProps, splitNames, type RootProps } from "../state/root.js";
import { useAnnouncements } from "./announcements.js";
import { queueEnglish, type NotificationQueueLabels } from "./labels.js";
import { NoticeRow } from "./notice.js";
import { useNoticeFocus } from "./visit.js";

export interface Notice {
  /** Pushing a notice with the ID of an earlier one replaces it. */
  id: string;
  /** What happened, in a sentence. */
  message: ReactNode;
  /** What it means. A danger notice interrupts and stays until someone dismisses it. */
  tone: StatusIndicatorProps["tone"];
  /**
   * Milliseconds until the notice leaves by itself. Allow at least 5000. A danger notice or one with an action stays.
   * @default 0
   */
  timeout?: number;
  /** One thing to do about it, such as Undo. It also dismisses the notice. */
  action?: {
    /** The text of the button. */
    label: string;
    /** Runs once the notice has left. */
    run: () => void;
  };
}
/** Root attributes go to the list. */
export type NotificationQueueProps = Ownership<readonly Notice[], "items", "defaultItems"> & {
  /** The notices, oldest first, when the application owns them. Keep each object the same between renders. */
  items?: readonly Notice[];
  /**
   * The notices to start with in a queue that owns its list.
   * @default []
   */
  defaultItems?: readonly Notice[];
  /** The name of the list. Defaults to `labels.label`. */
  label?: string;
  /**
   * Where notices appear. "inline" keeps them where the queue is, so put it beside the control they answer. The others
   * float at a corner of the screen, above every dialog. F8 moves focus there and back. Use one floating queue.
   * @default "inline"
   */
  placement?: "inline" | "bottom-end" | "top-end";
  /** Runs when a notice is dismissed, expires or runs its action. Remove it from `items` in answer. */
  onDismiss?: (id: string) => void;
  /** Adds and removes notices in a queue that owns its list. */
  handleRef?: Ref<NotificationHandle>;
  /** Replace the provider's labels for this queue. */
  labels?: NotificationQueueLabels;
} & RootProps<HTMLOListElement>;
export interface NotificationHandle {
  /** Add a notice at the end. */
  push: (notice: Notice) => void;
  /** Remove a notice. This also calls `onDismiss`. */
  dismiss: (id: string) => void;
}
// The page behind must not take these for its own. A dialog's scroll lock would cancel them, and a popover would close.
const contain = (event: SyntheticEvent) => event.stopPropagation();
const contained = { onWheel: contain, onTouchStart: contain, onTouchMove: contain, onMouseDown: contain };

// WebKit needs the scrolling element itself to accept wheel events, even when the pointer is on a child.
function watchOverflow(root: HTMLOListElement) {
  const measure = () => root.toggleAttribute("data-scrollable", root.scrollHeight > root.clientHeight);
  const observer = new ResizeObserver(measure);
  observer.observe(root);
  for (const item of root.children) observer.observe(item);
  measure();
  return () => {
    observer.disconnect();
    root.removeAttribute("data-scrollable");
  };
}

export function NotificationQueue({
  items,
  defaultItems,
  placement = "inline",
  onDismiss,
  ref,
  handleRef,
  label,
  labels: own,
  ...rest
}: NotificationQueueProps) {
  const labels = useLabels("notificationQueue", queueEnglish, own);
  const [names, attributes] = splitNames(rest);
  const [local, update] = useState<readonly Notice[]>(defaultItems ?? []);
  const list = items ?? local;
  const floating = placement !== "inline";
  function dismiss(id: string) {
    if (items === undefined) update((previousList) => previousList.filter((item) => item.id !== id));
    onDismiss?.(id);
  }
  useImperativeHandle(handleRef, () => ({
    push: (notice) => {
      if (items !== undefined) throw Error("Append to the controlled items list instead.");
      update((values) => [...values.filter((item) => item.id !== notice.id), notice]);
    },
    dismiss,
  }));
  const region = useRef<HTMLOListElement>(null);
  const merged = useMergedRef(region, ref);
  const [say, announcements] = useAnnouncements(list, region, items === undefined, labels.tones);
  const { showEmpty, paused, handlers } = useNoticeFocus(region, floating, list.length, () =>
    say([{ text: labels.empty }]),
  );
  const zIndex = useElevationAbove();
  // Keep the newest notice in view when there are more than fit, unless someone scrolled back to the others.
  const atEnd = useRef(true);
  const follow = ({ currentTarget: root }: UIEvent<HTMLElement>) => {
    atEnd.current = root.scrollTop + root.clientHeight > root.scrollHeight - 2;
  };
  useEffect(() => {
    const root = region.current;
    if (!floating || !root || !list.length) return;
    if (atEnd.current) root.scrollTop = root.scrollHeight;
    return watchOverflow(root);
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- Only a change of the list moves it.
  }, [list, floating]);
  const notices = (
    <>
      <ol
        {...(floating && { "aria-keyshortcuts": "F8" })}
        {...rootProps("aq-notices", attributes)}
        aria-label={label ?? labels.label}
        {...names}
        {...(floating && { ...contained, "data-placement": placement, style: { zIndex, ...attributes.style } })}
        {...handlers}
        onScroll={follow}
        tabIndex={-1}
        ref={merged}
      >
        {showEmpty && <li className="aq-notices-empty">{labels.empty}</li>}
        {list.map((item) => (
          <NoticeRow
            key={item.id}
            item={item}
            paused={paused}
            labels={labels}
            remove={() => {
              dismiss(item.id);
            }}
          />
        ))}
      </ol>
      {announcements}
    </>
  );
  return <OptionalPortal withinPortal={floating}>{notices}</OptionalPortal>;
}
