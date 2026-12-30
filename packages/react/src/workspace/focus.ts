/**
 * Remember whether an element holds focus. Engines may blur a control that a narrower layout hides before a resize
 * observer can ask where focus was.
 */
export function watchFocus(element: HTMLElement) {
  let held = element.contains(document.activeElement);
  const remember = () => {
    held = true;
  };
  const forget = (event: FocusEvent) => {
    if (event.relatedTarget || element.getClientRects().length) held = false;
  };
  element.addEventListener("focusin", remember);
  element.addEventListener("focusout", forget);
  return {
    /** True while focus is inside, or was lost only because the element disappeared. */
    held: () => held && (element.contains(document.activeElement) || document.activeElement === document.body),
    forget: () => {
      held = false;
    },
    stop: () => {
      element.removeEventListener("focusin", remember);
      element.removeEventListener("focusout", forget);
    },
  };
}
