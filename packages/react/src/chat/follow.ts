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

function anchorTop(place: Place, region: HTMLElement, body: HTMLElement) {
  const row = Array.from(body.children).find((node) => node.getAttribute("data-key") === place.id);
  return (
    region.scrollTop + (row ? row.getBoundingClientRect().top - region.getBoundingClientRect().top - place.offset : 0)
  );
}

interface Position {
  last: number;
  following: boolean;
  anchor?: Place | null;
  first?: string | undefined;
  question: string | undefined;
  waiting: boolean;
}

function observe(
  region: HTMLElement,
  body: HTMLElement,
  reader: Position,
  reserve: ((region: HTMLElement, body: HTMLElement) => void) | undefined,
  track: () => void,
) {
  function measure() {
    if (!region.clientHeight) return;
    // If everything fits, scrolling back to the end may not have generated an event.
    if (!reserve && !reader.following && region.scrollHeight <= region.clientHeight) track();
    if (!reserve && reader.following) {
      showEnd(region, body);
      reader.last = region.scrollTop;
    } else if (reader.anchor || reserve) {
      // Compute the target before writing scrollTop. A simultaneous collapse can clamp the write
      // until the wrapper is tall enough to hold the reader's place.
      if (reader.anchor) reader.last = anchorTop(reader.anchor, region, body);
      reserve?.(region, body);
      region.scrollTop = reader.last;
    }
  }
  // A scroll event can still be queued when a pause starts. At the end a collapse may have clamped us.
  if (reserve && !reader.anchor && !atEnd(region)) track();
  measure();
  const observer = new ResizeObserver(measure);
  observer.observe(body);
  observer.observe(region);
  return () => {
    observer.disconnect();
    // A reader can scroll before their scroll event arrives. Reconcile while the spacer still exists.
    if (reserve && region.clientHeight) track();
    body.parentElement!.style.minBlockSize = "";
  };
}

/** Whether the reader wants to follow is independent of a temporary pause imposed by the application. */
export function useFollow(messages: readonly Message[], waiting: boolean, paused = false) {
  const newest = messages.at(-1);
  const viewport = useRef<HTMLElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const question = messages.findLast(({ author }) => author === "user")?.id;
  const position = useRef<Position>({ last: 0, following: true, question, waiting });
  const [away, setAway] = useState<{ last: Message | undefined } | null>(null);
  const [gap, setGap] = useState(false);

  // Reserve the visible bottom on a wrapper. The grid inside must keep its natural height so its rows do
  // not stretch and the jump button only counts actual messages below the viewport.
  function reserve(region: HTMLElement, body: HTMLElement) {
    const bottom = position.current.last + region.clientHeight;
    body.parentElement!.style.minBlockSize = bottom + "px";
    setGap(body.offsetHeight - bottom >= 3);
  }
  function stay() {
    position.current.following = true;
    position.current.anchor = null;
    setAway(null);
  }
  function leave() {
    position.current.following = false;
    setAway((before) => before ?? { last: newest });
  }
  function resume() {
    const region = viewport.current,
      body = content.current;
    stay();
    if (!region || !body) return;
    // An explicit jump reaches the real end once, then the next resize obeys the pause again.
    body.parentElement!.style.minBlockSize = "";
    region.scrollTop = region.scrollHeight;
    position.current.last = region.scrollTop;
    if (paused) reserve(region, body);
  }
  function track() {
    const region = viewport.current,
      body = content.current,
      reader = position.current;
    if (!region || !body || (paused && region.scrollTop === reader.last)) return;
    // Small steps up through reserved space can each be within the end tolerance.
    if ((!paused || region.scrollTop > reader.last) && atEnd(region)) stay();
    else if (region.scrollTop < reader.last) leave();
    reader.last = region.scrollTop;
    if (paused) reserve(region, body);
    reader.anchor = reader.following ? null : placeIn(region, body);
  }
  const first = messages[0]?.id;
  useIsomorphicEffect(() => {
    const region = viewport.current,
      body = content.current,
      reader = position.current;
    if (!region || !body) return;
    // Prepending history retains the old first message. A replacement starts at its own end, even when paused.
    if (!messages.some((m) => m.id === reader.first || m.id === reader.anchor?.id)) resume();
    reader.first = first;
    return observe(region, body, reader, paused ? reserve : undefined, track);
  }, [first, paused]);
  // A shorter reply can reach its new end and then grow before the next scroll event arrives.
  useIsomorphicEffect(() => {
    const region = viewport.current,
      reader = position.current;
    if (!paused && region && reader.following && atEnd(region)) reader.last = region.scrollTop;
    // A retry can keep the question ID. Count the start of a new wait as well, including across Activity reveals.
    if (!paused && ((question && question !== reader.question) || (waiting && !reader.waiting))) resume();
    reader.question = question;
    reader.waiting = waiting;
  });
  return {
    viewport,
    content,
    leave,
    resume,
    track,
    away: paused ? gap : away !== null,
    more: away !== null && newest !== away.last && newest?.author === "assistant",
  };
}
