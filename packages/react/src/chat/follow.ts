import { useIsomorphicEffect } from "@mantine/hooks";
import { useRef, useState } from "react";

import type { Message } from "./session.js";

/** Where the reader was: a message, and how far below the top of the view it began. */
interface Place {
  id: string;
  offset: number;
}

const atEnd = (region: HTMLElement) => region.scrollHeight - region.scrollTop - region.clientHeight < 3;

/** Show the newest content, but not past the top of a question that is being edited. */
function showEnd(region: HTMLElement, body: HTMLElement) {
  region.scrollTop = region.scrollHeight;
  const field = body.querySelector(".aq-edit")?.getBoundingClientRect();
  if (!field) return;
  // An open field can start above the last screen. Show its top as well, as far as its end stays in view.
  const { top, bottom } = region.getBoundingClientRect();
  region.scrollTop -= Math.max(0, Math.min(top - field.top, bottom - field.bottom));
}

// Read back the browser's snapped offset. Start at the end so following a long conversation
// only measures visible rows. A later message can move when a preview opens above it.
function remember(reader: Position, region: HTMLElement, body: HTMLElement) {
  reader.last = region.scrollTop;
  const top = region.getBoundingClientRect().top;
  const row = Array.from(body.children).findLast((node) => node.getBoundingClientRect().top <= top);
  const id = row?.getAttribute("data-key");
  reader.anchor = row && id ? { id, offset: row.getBoundingClientRect().top - top } : null;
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
  history?: readonly Message[];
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
    // Print expands every message temporarily. Keep the screen position for the return from preview.
    if (!region.clientHeight || matchMedia("print").matches) return;
    if (!reserve && reader.following) {
      showEnd(region, body);
      remember(reader, region, body);
    } else {
      // Removing a tall message can clamp scrolling to the end. Restore the row before checking intent.
      if (reader.anchor) reader.last = anchorTop(reader.anchor, region, body);
      if (reserve) reserve(region, body);
      else {
        region.scrollTop = reader.last;
        if (atEnd(region)) track();
      }
    }
  }
  // A scroll event can still be queued when a pause starts. At the end a collapse may have clamped us.
  if (reserve && (!atEnd(region) || region.scrollTop > reader.last)) track();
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
  const reader = useRef<Position>({ last: 0, following: true, question, waiting }).current;
  // Null follows the end. Undefined records leaving an empty transcript.
  const [away, setAway] = useState<Message | undefined | null>(null);
  const [gap, setGap] = useState(false);

  // Keep fractional pixels. Rounding down can repeatedly clamp scrollTop and mimic a scroll away.
  function reserve(region: HTMLElement, body: HTMLElement) {
    const bottom = reader.last + region.getBoundingClientRect().height;
    body.parentElement!.style.minBlockSize = bottom + "px";
    if (reader.last !== region.scrollTop) {
      region.scrollTop = reader.last;
      remember(reader, region, body);
    }
    setGap(body.offsetHeight - bottom >= 3);
  }
  function stay() {
    reader.following = true;
    setAway(null);
  }
  function resume() {
    const region = viewport.current!,
      body = content.current!;
    stay();
    // An explicit jump reaches the real end once, then the next resize obeys the pause again.
    body.parentElement!.style.minBlockSize = "";
    region.scrollTop = region.scrollHeight;
    remember(reader, region, body);
    if (paused) reserve(region, body);
  }
  function track(focused = false) {
    const region = viewport.current,
      body = content.current;
    if (!region || !body) return;
    const delta = region.scrollTop - reader.last;
    if (paused && !delta) return;
    // Small steps up through reserved space can each be within the end tolerance.
    if ((!paused || delta > 0) && atEnd(region)) stay();
    else if (delta < 0 || focused) {
      reader.following = false;
      setAway((before) => (before === null ? newest : before));
    }
    remember(reader, region, body);
    if (paused) reserve(region, body);
  }
  useIsomorphicEffect(() => {
    const region = viewport.current!,
      body = content.current!;
    // A capped history can drop the oldest message. Only a disjoint history starts at its own end.
    const ids = new Set(reader.history?.map((m) => m.id));
    if (!messages.some((m) => ids.has(m.id))) resume();
    return observe(region, body, reader, paused ? reserve : undefined, track);
  }, [messages[0]?.id, paused]);
  // A shorter reply can reach its new end and then grow before the next scroll event arrives.
  useIsomorphicEffect(() => {
    const region = viewport.current;
    if (!paused && region && reader.following && atEnd(region)) reader.last = region.scrollTop;
    // A retry can keep the question ID. Count the start of a new wait as well, including across Activity reveals.
    if (!paused && ((question && question !== reader.question) || (waiting && !reader.waiting))) resume();
    reader.history = messages;
    reader.question = question;
    reader.waiting = waiting;
  });
  return {
    viewport,
    content,
    resume,
    track,
    away: paused ? gap : away !== null,
    more: away !== null && newest !== away && newest?.author === "assistant",
  };
}
