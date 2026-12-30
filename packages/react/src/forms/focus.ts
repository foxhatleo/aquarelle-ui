// Radio.Card is a button with the radio role.
const selected = 'input[type="radio"]:checked, [role="radio"][aria-checked="true"]';
const controls = 'input:not([type="hidden"]), select, textarea, button, [tabindex]:not([tabindex="-1"])';

function take(element: HTMLElement) {
  element.focus();
  return element.ownerDocument.activeElement === element;
}

/**
 * Focus a field by the element that carries its ID. Groups such as RadioGroup and PinInput put the ID on a wrapper,
 * so use the control that the Tab key would reach. Returns whether focus moved.
 */
export function focusField(target: HTMLElement): boolean {
  const inner = Array.from(target.querySelectorAll<HTMLElement>(controls));
  const checked = inner.filter((element) => element.matches(selected));
  const focused = [target, ...checked, ...inner].find(take);
  // Focus alone can leave part of a field offscreen in WebKit. For a group, include its label.
  if (focused) target.scrollIntoView({ block: "nearest" });
  return !!focused;
}
