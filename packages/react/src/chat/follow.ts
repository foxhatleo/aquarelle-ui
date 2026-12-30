import { useIsomorphicEffect } from "@mantine/hooks";
import { useRef, useState } from "react";

import type { Message } from "./session.js";

/** Where the reader was: a message, and how far below the top of the view it began. */
interface Place {
  id: string;
  offset: number;
}

export const atEnd = (region: HTMLElement) => region.scrollHeight - region.scrollTop - region.clientHeight < 3;

/** Show the newest content, but not past the top of a question that is being edited. */
function showEnd(region: HTMLElement, body: HTMLElement) {
  region.scrollTop = region.scrollHeight;
  const field = body.querySelector(".aq-edit")?.getBoundingClientRect();
  if (!field) return;
  // An open field can start above the last screen. Show its top as well, as far as its end stays in view.
  const { top, bottom } = region.getBoundingClientRect();
  region.scrollTop -= Math.max(0, Math.min(top - field.top, bottom - field.bottom));
}

function placeIn(region: HTMLElement, body: HTMLElement): Place | null {
  const top = region.getBoundingClientRect().top;
  const row = Array.from(body.children).find((node) => node.getBoundingClientRect().bottom > top);
  const id = row?.getAttribute("data-key");
  return row && id ? { id, offset: row.getBoundingClientRect().top - top } : null;
}

function returnTo(place: Place, region: HTMLElement, body: HTMLElement) {
  const row = Array.from(body.children).find((node) => node.getAttribute("data-key") === place.id);
  if (row) region.scrollTop += row.getBoundingClientRect().top - region.getBoundingClientRect().top - place.offset;
}

/** Keep a scrolling transcript at its end, or hold the place of a reader who has scrolled away from it. */
export function useFollow(messages: readonly Message[], waiting: boolean) {
  const last = useRef(0);
  const viewport = useRef<HTMLElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  // While the reader is away from the end, the message that was last when they left it.
  const [away, setAway] = useState<{ last: Message | undefined } | null>(null);
  const anchor = useRef<Place | null>(null);
  const first = messages[0]?.id;
  const newest = messages.at(-1);
  const question = messages.findLast(({ author }) => author === "user")?.id;
  const handled = useRef({ question, waiting });
  function stay() {
    follow.current = true;
    anchor.current = null;
    setAway(null);
  }
  function leave() {
    follow.current = false;
    setAway((before) => before ?? { last: newest });
  }
  function resume() {
    const region = viewport.current;
    stay();
    if (!region) return;
    region.scrollTop = region.scrollHeight;
    last.current = region.scrollTop;
  }
  useIsomorphicEffect(() => {
    const region = viewport.current,
      body = content.current;
    if (!region || !body) return;
    function measure() {
      if (!region || !body) return;
      if (follow.current) {
        showEnd(region, body);
        last.current = region.scrollTop;
      } else if (anchor.current) returnTo(anchor.current, region, body);
    }
    // Another conversation can be too short to scroll, so no scroll event will say that the reader is at its end.
    if (region.scrollHeight <= region.clientHeight) stay();
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(body);
    observer.observe(region);
    return () => observer.disconnect();
  }, [first]);
  // Shorter content pulls the view back to its new end. Remember that place, or its scroll event would pass for a reader
  // who scrolls up, once more of a reply has arrived below.
  useIsomorphicEffect(() => {
    const region = viewport.current;
    if (region && follow.current && atEnd(region)) last.current = region.scrollTop;
  });
  // Whoever asks wants to see the answer. A repeated question keeps its ID, so a new wait counts as well. Compare with
  // the last request, because effects also run when a hidden conversation returns.
  useIsomorphicEffect(() => {
    const before = handled.current;
    handled.current = { question, waiting };
    if ((question && question !== before.question) || (waiting && !before.waiting)) resume();
  }, [question, waiting]);
  function track() {
    const region = viewport.current,
      body = content.current;
    if (!region || !body) return;
    if (atEnd(region)) stay();
    else if (region.scrollTop < last.current) leave();
    last.current = region.scrollTop;
    anchor.current = follow.current ? null : placeIn(region, body);
  }
  return {
    viewport,
    content,
    away: away !== null,
    /** Whether a reply has arrived or grown since the reader left. */
    more: away !== null && newest !== away.last && newest?.author === "assistant",
    leave,
    resume,
    track,
  };
}
