"use client";
import { useRef, type MouseEvent } from "react";

const controls = "a, button, input, select, textarea, summary";
/** The control that a click reaches. A label passes its click on, so both count as one. */
const controlOf = (target: Element) => target.closest("label")?.control ?? target.closest(controls) ?? target;

/**
 * The selection actions cover rows and let go of them as the selection changes. Returns a capture handler that drops
 * the second of two quick taps when only one of them was meant for the actions, or for a different action.
 */
export function useTapGuard(actions: string) {
  const last = useRef<{ control: Element; inside: boolean; time: number; x: number; y: number } | null>(null);
  return (event: MouseEvent<HTMLElement>) => {
    const { currentTarget, detail, timeStamp: time, clientX: x, clientY: y } = event;
    const target = event.target as Element;
    // React also reports clicks in a dialog or menu that an action opens. Key presses have no click count.
    if (!detail || !currentTarget.contains(target)) {
      last.current = null;
      return;
    }
    const before = last.current;
    const control = controlOf(target);
    const inside = !!target.closest(actions);
    // Phones report each tap as a first click, so compare the time and place too.
    const repeated =
      !!before && (detail > 1 || (time - before.time < 500 && Math.hypot(x - before.x, y - before.y) < 24));
    if (repeated && control !== before.control && (inside || before.inside)) {
      event.preventDefault();
      event.stopPropagation();
      last.current = { ...before, time, x, y };
    } else last.current = { control, inside, time, x, y };
  };
}
