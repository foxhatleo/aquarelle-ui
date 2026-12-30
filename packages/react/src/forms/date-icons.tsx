import { CalendarBlankBold, CaretDownBold, CaretLeftBold, CaretRightBold } from "../icons/phosphor.js";

// The icons of the date fields in one place. In an ActionIcon they take the size that fits it.
export const CalendarIcon = CalendarBlankBold;

const carets = { start: CaretLeftBold, end: CaretRightBold, down: CaretDownBold };
/** `start` and `end` turn around in a right-to-left layout. */
export function ChevronIcon({ to }: { to: keyof typeof carets }) {
  const Caret = carets[to];
  return <Caret className="aq-date-chevron" data-to={to} {...(to === "down" && { size: 12 })} />;
}
