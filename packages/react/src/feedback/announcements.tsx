import { VisuallyHidden } from "@mantine/core";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

import type { Tones } from "./labels.js";
import type { Notice } from "./queue.js";

interface Words {
  tone?: Notice["tone"];
  text: string;
}
let serial = 0;

/**
 * Announce each new notice once. A live list would also read its buttons, one of which repeats the message. Notices
 * that are there from the start are part of the page and stay silent.
 */
export function useAnnouncements(
  list: readonly Notice[],
  region: RefObject<HTMLElement | null>,
  owned: boolean,
  tones: Tones,
) {
  const [spoken, speak] = useState<readonly (Words & { key: number })[]>([]);
  const say = useCallback((words: Words[]) => {
    const added = words.map((entry) => ({ ...entry, key: serial++ }));
    speak((before) => [...before, ...added]);
  }, []);
  useEffect(() => {
    if (!spoken.length) return;
    // Someone who reads through the page later should not meet the message twice.
    const timer = setTimeout(() => speak([]), 5000);
    return () => clearTimeout(timer);
  }, [spoken]);

  const known = useRef<Map<string, { item: Notice; text: string }> | null>(null);
  useEffect(() => {
    const before = known.current;
    const rows = region.current?.querySelectorAll("[data-aq-message]");
    const now = list.map((item, i) => ({ item, text: rows?.[i]?.textContent ?? "" }));
    known.current = new Map(now.map((entry) => [entry.item.id, entry]));
    const added = now.filter(({ item, text }) => {
      const last = before?.get(item.id);
      if (!last) return before !== null;
      // An owner may build its list during render, so only different words make its notice new.
      return last.item !== item && (owned || last.text !== text || last.item.tone !== item.tone);
    });
    if (added.length) say(added.map(({ item, text }) => ({ tone: item.tone, text })));
  }, [list, region, owned, say]);

  const read = (urgent: boolean) =>
    spoken
      .filter(({ tone }) => (tone === "danger") === urgent)
      .map(({ key, tone, text }) => (
        <span key={key}>
          {tone && tone !== "neutral" && tones[tone] + " "}
          {text}
        </span>
      ));
  // Without this, both regions read everything again on each change.
  const regions = (
    <>
      <VisuallyHidden component="output" aria-atomic={false}>
        {read(false)}
      </VisuallyHidden>
      <VisuallyHidden role="alert" aria-atomic={false}>
        {read(true)}
      </VisuallyHidden>
    </>
  );
  return [say, regions] as const;
}
