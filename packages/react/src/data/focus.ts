"use client";
import { useEffect, useRef, type FocusEvent } from "react";

const count = ".aq-bulk > output";

/**
 * Keep keyboard focus in the collection when the control that held it disappears or becomes inert. `waiting` is true
 * while the selection actions are unavailable.
 */
export function useKeptFocus(chosen: number, waiting: boolean) {
  const root = useRef<HTMLDivElement>(null);
  const last = useRef<{ field: Element; bulk: boolean } | null>(null);
  function recover() {
    const lost = last.current;
    if (!lost) return;
    // The count is clipped once nothing is selected, so it cannot keep the focus it was given.
    const emptied = !chosen && lost.field.matches(count);
    if (!emptied && lost.field.isConnected && !lost.field.closest("[inert]")) return;
    // An inert control can stay active until the browser next renders.
    if (document.activeElement !== document.body && document.activeElement !== lost.field) return;
    last.current = null;
    // Stay beside the remaining selection. Otherwise return to the start of the collection.
    if (lost.bulk && chosen) root.current?.querySelector<HTMLElement>(count)?.focus({ preventScroll: true });
    else root.current?.querySelector("input")?.focus();
  }
  useEffect(recover);
  useEffect(() => {
    // A click must not scroll what it points at, and text fields match :focus-visible either way. The styles read this too.
    const track = ({ type }: Event) => root.current?.toggleAttribute("data-pointer", type === "pointerdown");
    addEventListener("pointerdown", track, true);
    addEventListener("keydown", track, true);
    return () => {
      removeEventListener("pointerdown", track, true);
      removeEventListener("keydown", track, true);
    };
  }, []);
  useEffect(() => {
    if (!waiting) return;
    // A dialog that an action opened cannot return focus to that action now, and it closes without a render here.
    const removals = new MutationObserver(recover);
    removals.observe(document.body, { childList: true, subtree: true });
    return () => removals.disconnect();
  });
  return {
    root,
    onBlurCapture: (event: FocusEvent) => {
      const field = event.target;
      queueMicrotask(() => {
        const left = field.isConnected && !field.closest("[inert]") && field !== document.activeElement;
        if (left && last.current?.field === field) last.current = null;
      });
    },
    onFocusCapture: (event: FocusEvent) => {
      const { target: field, currentTarget: holder } = event;
      last.current = { field, bulk: false };
      // Safari counts a control under the actions as visible. Scrolling it into view honors its scroll margin.
      if (!holder.hasAttribute("data-pointer") && holder.contains(field) && field.matches("tbody :focus-visible"))
        field.scrollIntoView({ block: "nearest", inline: "nearest" });
    },
    /** Runs after the handler above, also for focus in a dialog that an action opens. */
    onBulkFocus: () => {
      if (last.current) last.current.bulk = true;
    },
  };
}
