import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type RefObject,
} from "react";

import { tabStops } from "../state/focus.js";
import { useLayer } from "../state/layers.js";

/** Screen readers skip everything outside a modal dialog, so a visited list lifts that until the reader returns. */
function liftModality() {
  const dialogs = document.querySelectorAll("[aria-modal=true]");
  for (const dialog of dialogs) dialog.setAttribute("aria-modal", "false");
  return () => {
    for (const dialog of dialogs) dialog.setAttribute("aria-modal", "true");
  };
}

/**
 * A dialog keeps focus inside itself, so a floating list above it needs its own way in and out. F8 goes to the list.
 * F8, Escape, Tab past either end and the last dismissal return to where the reader was.
 */
function useVisit(region: RefObject<HTMLElement | null>, floating: boolean, count: number) {
  // The element that had focus, then its dialog in case that element has gone.
  const origin = useRef<HTMLElement[]>([]);
  const [visiting, visit] = useState(false);
  const [paused, pause] = useState(false);
  const leave = useCallback(() => {
    visit(false);
    pause(false);
  }, []);
  const back = useCallback(() => {
    leave();
    return origin.current.some((place) => {
      place.focus({ preventScroll: true });
      return document.activeElement === place;
    });
  }, [leave]);
  const finish = useCallback(() => {
    if (!back() && document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }, [back]);
  useLayer(visiting, finish);
  useEffect(() => (visiting ? liftModality() : undefined), [visiting]);
  useEffect(() => {
    // The remaining notices can expire while the list itself has focus.
    // oxlint-disable-next-line react/set-state-in-effect -- Focus can move only once the last notice has left the page.
    if (floating && !count && region.current?.contains(document.activeElement)) back();
  }, [floating, count, region, back]);
  useEffect(() => {
    if (!floating) return;
    const toggle = (event: globalThis.KeyboardEvent) => {
      const root = region.current;
      if (event.key !== "F8" || event.repeat || event.defaultPrevented || !root) return;
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (root.contains(document.activeElement)) finish();
      else if (count) {
        pause(true);
        root.focus({ preventScroll: true });
      } else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", toggle);
    return () => window.removeEventListener("keydown", toggle);
  }, [floating, count, region, finish]);

  function enter({ currentTarget: root, relatedTarget: from }: FocusEvent<HTMLElement>) {
    if (!floating || visiting) return;
    const known = from instanceof HTMLElement && !root.contains(from);
    const dialog = known && from.closest<HTMLElement>("[role=dialog]");
    origin.current = known ? [from, ...(dialog ? [dialog] : [])] : [];
    visit(true);
  }
  function pass(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== "Tab" || !visiting) return;
    // Safari skips buttons unless a setting changes that, and would continue behind the dialog.
    const stops = tabStops(event.currentTarget);
    const at = stops.indexOf(event.target as HTMLElement);
    const next = event.shiftKey ? stops[at - 1] : stops[at + 1];
    if (next) next.focus();
    // Without a dialog to return to, Tab continues through the page.
    else if (!origin.current[1] || !back()) return;
    event.preventDefault();
  }
  return { visiting, paused, enter, leave, back, pass };
}

/** Keep focus in the queue while its notices come and go. */
export function useNoticeFocus(
  region: RefObject<HTMLElement | null>,
  floating: boolean,
  count: number,
  onEmpty: () => void,
) {
  const { visiting, paused, enter, leave, back, pass } = useVisit(region, floating, count);
  // In the page, removing the focus target on blur shifts following controls between pointer down and click. Keep it
  // until a new notice replaces it. An untouched or expired queue stays silent.
  const [showEmpty, setShowEmpty] = useState(false);
  if (showEmpty && (count > 0 || (floating && !visiting))) setShowEmpty(false);
  const focused = useRef<{ node: Element; index: number; keyboard: boolean } | null>(null);
  useEffect(() => {
    const root = region.current;
    const last = focused.current;
    if (!root || !last || last.node.isConnected) return;
    focused.current = null;
    if (document.activeElement !== document.body) {
      if (!root.contains(document.activeElement)) leave();
      return;
    }
    if (floating && !count && (back() || !last.keyboard)) return;
    const adjacent = root.children[Math.min(last.index, root.children.length - 1)];
    const next = adjacent?.querySelector<HTMLElement>("[data-aq-dismiss]");
    // Never land on an action, which another key press would run. After a click, focus inside a notice would pause it.
    if (next && last.keyboard) next.focus();
    else root.focus({ preventScroll: true });
  });
  const handlers = {
    onFocusCapture: (event: FocusEvent<HTMLElement>) => {
      const { currentTarget: root, target: node } = event;
      enter(event);
      if (node === root && !count && !showEmpty) {
        setShowEmpty(true);
        onEmpty();
      }
      const index = Array.from(root.children).findIndex((row) => row.contains(node));
      focused.current = index < 0 ? null : { node, index, keyboard: node.matches(":focus-visible") };
    },
    // A button that already has keyboard focus can still be clicked, so the last press decides. Keys report no detail.
    onClickCapture: (event: MouseEvent) => {
      if (focused.current) focused.current.keyboard = event.detail === 0;
    },
    onBlurCapture: ({ currentTarget: root, target: node, relatedTarget: next }: FocusEvent<HTMLElement>) => {
      queueMicrotask(() => {
        // A removed control is handled above. One that is still active belongs to a window in the background.
        if (!node.isConnected || document.activeElement === node) return;
        if (focused.current?.node === node) focused.current = null;
        if (!root.contains(next)) leave();
      });
    },
    onKeyDownCapture: pass,
  };
  return { showEmpty: showEmpty && !count, paused, handlers };
}
