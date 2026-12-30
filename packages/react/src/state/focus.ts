import { getSingleElementChild } from "@mantine/core";
import { cloneElement, useCallback, useRef, type FocusEvent, type MouseEvent, type ReactNode } from "react";

/**
 * Focus the button that is about to open something, so focus can return there. Safari leaves a clicked button
 * unfocused and moves focus to the page or dialog around it. If focus is elsewhere, the button refused it on purpose,
 * as an editor's toolbar does.
 */
export function focusOpener(event: MouseEvent<HTMLElement> | undefined) {
  const opener = event?.currentTarget;
  if (opener?.ownerDocument.activeElement?.contains(opener)) opener.focus({ preventScroll: true });
}
/** Do the same for the element inside a Mantine target, before Mantine or the application opens the surface. */
export function withOpener(children: ReactNode) {
  const child = getSingleElementChild(children);
  if (!child) return children;
  const { onClick } = child.props as { onClick?: (event: MouseEvent<HTMLElement>) => void };
  return cloneElement(child, {
    onClick: (event: MouseEvent<HTMLElement>) => {
      focusOpener(event);
      onClick?.(event);
    },
  } as object);
}

/**
 * Scroll a focused control out from behind the title and footer of its dialog. Both stay in view, and Safari ignores
 * scroll padding by itself.
 */
export function reveal({ target }: FocusEvent<HTMLElement>) {
  const dialog = target.closest<HTMLElement>("[role=dialog]");
  const footer = dialog?.querySelector<HTMLElement>(".aq-dialog-footer");
  // A click must not move what it lands on.
  if (!dialog || !footer || target.closest("header,.aq-dialog-footer") || target.matches(":active")) return;
  const header = dialog.querySelector("header")?.offsetHeight ?? 0;
  dialog.style.scrollPaddingBlock = `${header + 8}px ${footer.offsetHeight + 8}px`;
  target.scrollIntoView({ block: "nearest" });
}

const controls = "a[href],button,input,select,textarea,summary,[tabindex],[contenteditable]";
/** The controls inside an element that Tab can reach. */
export const tabStops = (scope: Element) =>
  Array.from(scope.querySelectorAll<HTMLElement>(controls)).filter(
    (el) =>
      el.tabIndex >= 0 &&
      !el.matches(":disabled") &&
      !el.closest("[inert],[aria-hidden=true]") &&
      el.checkVisibility({ visibilityProperty: true }),
  );
/** The control after an element, or the last one before it. A dialog keeps focus inside. */
function neighbour(root: Element) {
  const scope = root.closest("[role=dialog],[role=alertdialog]") ?? root.ownerDocument.body;
  const others = tabStops(scope).filter((el) => !root.contains(el));
  return others.find((el) => root.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) ?? others.at(-1);
}
/**
 * Call this when a press moves focus or uncovers another control. The repeats of a held Enter and the rest of a double
 * click must not press that control. The next press of its own counts again.
 */
export function ignoreRepeats() {
  const over = new AbortController();
  const check = (event: Event) => {
    if (event instanceof KeyboardEvent) {
      if (event.type === "keyup" || !event.repeat) over.abort();
      else if (event.key === "Enter") event.preventDefault();
    } else if ((event as UIEvent).detail < 2) over.abort();
    else {
      event.preventDefault();
      event.stopPropagation();
    }
  };
  for (const type of ["keydown", "keyup", "mousedown", "click", "dblclick"] as const)
    window.addEventListener(type, check, { capture: true, signal: over.signal });
}
/**
 * Keep a keyboard reader's place when a surface they dismissed takes the focused control with it. After a click nothing
 * moves, so no screen keyboard opens. Call `leave` with the request and give the surface the ref.
 */
export function useFocusAfter() {
  const leaving = useRef(false);
  const ref = useCallback((root: HTMLElement | null) => {
    if (!root) return;
    return () => {
      // React runs this just before it removes the element, however long the owner took to agree.
      const active = root.ownerDocument.activeElement;
      if (!leaving.current || !root.contains(active) || !active?.matches(":focus-visible")) return;
      leaving.current = false;
      const next = neighbour(root);
      requestAnimationFrame(() => {
        // The page may have moved focus itself.
        if (!next || root.isConnected || document.activeElement !== document.body) return;
        ignoreRepeats();
        next.focus();
      });
    };
  }, []);
  const leave = useCallback(() => {
    leaving.current = true;
  }, []);
  return { ref, leave };
}
