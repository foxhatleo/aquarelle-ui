import { page, userEvent, type Locator } from "vitest/browser";

/** The parts of a date in a DateRange or DateField, such as those of "From". */
export const partsOfDate = (name: string) => page.getByRole("spinbutton", { name: new RegExp(`^${name} `) });
export const part = (name: string) => page.getByRole("spinbutton", { name, exact: true });
/** Put a whole date into the first part, as a paste does. */
export const fillDate = (name: string, day: string) => userEvent.fill(partsOfDate(name).first(), day);
/** The date on screen, for a page in the English of the United States. */
export function shownDate(name: string) {
  const [month, day, year] = partsOfDate(name)
    .elements()
    .map((field) => (field as HTMLInputElement).value);
  return year ? [year, month, day].join("-") : [month, day, year].join("");
}
/** Why the browser would hold back the form. */
export const complaint = (name: string) =>
  partsOfDate(name)
    .elements()
    .map((field) => (field as HTMLInputElement).validationMessage)
    .find(Boolean) ?? "";
/** Without the pointer, which every page of one Firefox has to wait for. */
export const focus = (target: Locator) => (target.element() as HTMLElement).focus();
export function press(target: Locator) {
  focus(target);
  (target.element() as HTMLElement).click();
}
