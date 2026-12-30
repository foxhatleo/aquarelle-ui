"use client";
import { CloseButton, VisuallyHidden } from "@mantine/core";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { StatusIndicator } from "../patterns/status-indicator.js";
import type { CompleteLabels } from "../provider/localization.js";
import { Button } from "../state/actions.js";
import { ignoreRepeats } from "../state/focus.js";
import type { Notice } from "./queue.js";

/** One notice with its action, its Dismiss button and its timer. */
export function NoticeRow({
  item,
  remove,
  labels,
  paused,
}: {
  item: Notice;
  remove: () => void;
  labels: CompleteLabels["notificationQueue"];
  paused: boolean;
}) {
  const [hover, pointer] = useState(false),
    [focus, focused] = useState(false);
  const timeout = item.tone === "danger" || item.action ? 0 : (item.timeout ?? 0);
  const remaining = useRef(timeout);
  const done = useRef(remove);
  useEffect(() => {
    done.current = remove;
  }, [remove]);
  const previous = useRef(item);
  useEffect(() => {
    if (previous.current !== item) {
      previous.current = item;
      remaining.current = timeout;
    }
    if (!timeout || hover || focus || paused) return;
    const start = performance.now();
    const timer = setTimeout(() => done.current(), remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current = Math.max(0, remaining.current - performance.now() + start);
    };
  }, [item, hover, focus, paused, timeout]);
  function answer(run?: () => void) {
    // Another notice, a dialog or the page takes its place.
    ignoreRepeats();
    if (!run) return remove();
    // Focus leaves the notice first, so a dialog that the action opens can return it there.
    flushSync(remove);
    run();
  }
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- Pause dismissal for both keyboard and pointer users.
    <li
      // A tap enters without leaving, so it would pause the notice until the next tap elsewhere.
      onPointerEnter={(event) => pointer(event.pointerType !== "touch")}
      onPointerLeave={() => pointer(false)}
      onFocus={() => focused(true)}
      onBlur={() => focused(false)}
    >
      <div>
        <StatusIndicator tone={item.tone}>
          {item.tone !== "neutral" && <VisuallyHidden component="span">{labels.tones[item.tone]} </VisuallyHidden>}
          <span data-aq-message>{item.message}</span>
        </StatusIndicator>
        {item.action && (
          <Button className="aq-flush" variant="subtle" size="xs" onClick={() => answer(() => item.action?.run())}>
            {item.action.label}
          </Button>
        )}
      </div>
      <CloseButton
        aria-label={labels.dismiss(typeof item.message === "string" ? item.message : undefined)}
        className="aq-flush"
        data-aq-dismiss
        onClick={() => answer()}
      />
    </li>
  );
}
