"use client";

import { useIsomorphicEffect, useMergedRef } from "@mantine/hooks";
import { useRef, useState, type ReactNode } from "react";

import { rootProps, splitNames, type RootProps } from "../state/root.js";

export interface ScrollRegionProps extends RootProps<HTMLDivElement> {
  /** Names the region while its content overflows. Otherwise it is a plain element, which cannot carry a name. */
  label: string;
  /** What scrolls when it does not fit. */
  children: ReactNode;
}

/**
 * Fade the edge where more content waits. The stylesheet decides when this mask shows. A scrollbar that takes up space
 * is on screen all the time. It shows the way already, and its ends would fade with the content.
 */
function markEdges(element: HTMLElement) {
  // Right-to-left content scrolls towards negative positions.
  const before = Math.abs(element.scrollLeft);
  const room = element.scrollWidth - element.clientWidth;
  // A border is thinner than a scrollbar.
  const cut = room >= 1 && element.offsetHeight - element.clientHeight < 8;
  // The limit is above the longest fade. A value that stays the same saves work for everything inside while scrolling.
  const fade = (distance: number) => `min(1.5rem, ${Math.min(Math.max(distance, 0), 48)}px)`;
  const stops = `transparent, #000 ${fade(before)}, #000 calc(100% - ${fade(room - before)}), transparent`;
  // Without a value, a region inside another one would take the mask around it.
  const mask = cut ? `linear-gradient(calc(90deg * var(--aq-inline-sign, 1)), ${stops})` : "none";
  element.style.setProperty("--aq-edges", mask);
}

// A redundant focus stop on every short table gets in the way of keyboard navigation.
export function ScrollRegion({ label, children, ref, ...rest }: ScrollRegionProps) {
  const [names, root] = splitNames(rest);
  const region = useRef<HTMLDivElement>(null);
  const merged = useMergedRef(region, ref);
  const content = useRef<HTMLDivElement>(null);
  // Provide a keyboard stop during SSR until layout can be measured.
  const [overflow, setOverflow] = useState(true);
  useIsomorphicEffect(() => {
    const element = region.current;
    const child = content.current;
    if (!element || !child) return;
    const mark = () => markEdges(element);
    const measure = () => {
      mark();
      setOverflow(
        element.scrollWidth > element.clientWidth ||
          element.scrollHeight > element.clientHeight ||
          element === document.activeElement,
      );
    };
    // A blur between two animation frames can observe an intermediate width that ResizeObserver misses.
    let frame = 0;
    function afterBlur() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    }
    element.addEventListener("blur", afterBlur);
    element.addEventListener("scroll", mark, { passive: true });
    const size = new ResizeObserver(measure);
    size.observe(element);
    size.observe(child);
    const changes = new MutationObserver(measure);
    changes.observe(child, { attributes: true, characterData: true, childList: true, subtree: true });
    element.addEventListener("load", measure, true);
    document.fonts?.addEventListener("loadingdone", measure);
    measure();
    return () => {
      cancelAnimationFrame(frame);
      element.removeEventListener("blur", afterBlur);
      element.removeEventListener("scroll", mark);
      size.disconnect();
      changes.disconnect();
      element.removeEventListener("load", measure, true);
      document.fonts?.removeEventListener("loadingdone", measure);
    };
  }, []);
  return (
    <div
      {...rootProps("aq-scroll-region aq-focus", root)}
      ref={merged}
      {...(overflow ? { role: "region", "aria-label": label, ...names, tabIndex: 0 } : {})}
    >
      <div ref={content}>{children}</div>
    </div>
  );
}
