import "../src/styles/styles.css";
import "../src/forms/styles.css";
import { expect, test, vi } from "vitest";
import { commands, page, userEvent } from "vitest/browser";

import { DateField, DateRange, type Dates } from "../src/forms/index.js";
import { Modal } from "../src/index.js";
import { focus, part, press, shownDate } from "./dates.js";
import { instant, render } from "./render.js";

const march: Dates = { start: "2027-03-13", end: "2027-04-05" };
const opener = () => page.getByRole("button", { name: "Calendar" });
const dialog = () => page.getByRole("dialog", { name: /Calendar$/ });
const type = (keys: string) => userEvent.keyboard(keys);
/** Days outside the month repeat those of the next one, but only the day in its own month takes the focus. */
const day = (name: string) => page.elementLocator(cell(name)!);
const cell = (name: string) => document.querySelector<HTMLElement>(`td[tabindex][aria-label$="${name}"]`);
const focused = () => document.activeElement?.getAttribute("aria-label");
const gone = () => expect.element(page.getByRole("grid").first()).not.toBeInTheDocument();
async function open() {
  press(opener());
  await expect.element(page.getByRole("grid").first()).toBeVisible();
  await expect.poll(() => document.activeElement?.localName).toBe("td");
}
const marked = (name: string) => Array.from(document.querySelectorAll(`td[${name}]`), (one) => Number(one.textContent));

test("a period takes its first day, then its last, in either order", async () => {
  await page.viewport(1000, 800);
  const onChange = vi.fn<(dates: Dates) => void>();
  await render(<DateRange label="Period" defaultValue={march} onChange={onChange} />);
  await open();
  // The dialog reads its status when it opens. The matcher for descriptions does not know output elements.
  await expect
    .element(dialog())
    .toHaveAttribute("aria-describedby", page.getByText("Choose the first day.").element().id);
  expect(focused()).toBe("Saturday, March 13, 2027");
  expect(marked("data-chosen")).toEqual([13, 5]);
  expect(marked("data-span")).toHaveLength(24);

  await userEvent.click(day("March 20, 2027"));
  await expect.element(page.getByText("Choose the last day.")).toBeInTheDocument();
  // Nothing changes until both days are known.
  expect(onChange).not.toHaveBeenCalled();
  expect(marked("data-chosen")).toEqual([20]);
  await userEvent.hover(day("March 17, 2027"));
  await expect.poll(() => marked("data-span")).toEqual([17, 18, 19, 20]);
  expect(cell("March 18, 2027")).toHaveAttribute("aria-selected", "true");
  await userEvent.click(day("March 17, 2027"));
  expect(onChange.mock.calls).toEqual([[{ start: "2027-03-17", end: "2027-03-20" }]]);
  await gone();
  await expect.element(opener()).toHaveFocus();
  await expect.element(opener()).toHaveAccessibleDescription(/^March 17\W+20, 2027$/);
});

test("the keyboard alone chooses a period across months", async () => {
  await page.viewport(400, 800);
  const onChange = vi.fn<(dates: Dates) => void>();
  await render(<DateRange label="Period" defaultValue={march} onChange={onChange} />);
  focus(part("From day"));
  await type("{Alt>}{ArrowDown}{/Alt}");
  await expect.poll(focused).toBe("Saturday, March 13, 2027");
  expect(page.getByRole("grid").elements()).toHaveLength(1);
  await type("{End}{ArrowDown}{ArrowDown}{Enter}");
  expect(focused()).toBe("Saturday, March 27, 2027");
  await type("{ArrowRight}");
  await type("{PageDown}");
  await expect.poll(focused).toBe("Wednesday, April 28, 2027");
  expect(marked("data-span").at(-1)).toBe(28);
  await type("{Home} ");
  expect(onChange.mock.calls).toEqual([[{ start: "2027-03-27", end: "2027-04-25" }]]);
  // Focus returns to where the calendar was opened.
  await expect.element(part("From day")).toHaveFocus();
  await gone();
});

test("a single day closes the calendar at once", async () => {
  const onChange = vi.fn<(day: string) => void>();
  await render(<DateField label="Date" defaultValue="2027-03-13" onChange={onChange} />);
  await open();
  await expect.element(dialog()).not.toHaveAccessibleDescription();
  press(day("March 16, 2027"));
  expect(onChange.mock.calls).toEqual([["2027-03-16"]]);
  await gone();
  // Opening it once more starts from the new day, and the button closes it too.
  await open();
  expect(focused()).toBe("Tuesday, March 16, 2027");
  press(opener());
  await gone();
  expect(await commands.audit()).toEqual([]);
});

test("days outside the limits cannot be reached or chosen", async () => {
  const onChange = vi.fn<(day: string) => void>();
  await render(<DateField label="Date" min="2027-03-05" max="2027-04-10" onChange={onChange} />);
  await open();
  // Today is outside, so the closest day comes first.
  expect(focused()).toBe("Friday, March 5, 2027");
  await expect.element(page.getByRole("button", { name: "Previous month" })).toBeDisabled();
  press(day("March 4, 2027"));
  await type("{ArrowLeft}");
  expect(focused()).toBe("Friday, March 5, 2027");
  expect(cell("March 4, 2027")).toHaveAttribute("aria-disabled", "true");
  expect(onChange).not.toHaveBeenCalled();
  // The arrow that has done its work gives the focus away.
  const next = page.getByRole("button", { name: "Next month" });
  focus(next);
  await type("{Enter}");
  await expect.element(next).toBeDisabled();
  await expect.poll(focused).toBe("Monday, April 5, 2027");
  await expect.element(page.getByText("April 2027")).toBeInTheDocument();
  press(page.getByRole("button", { name: "April", exact: true }));
  const allowed = () =>
    Array.from(document.querySelectorAll("[role=option]:not([aria-disabled])"), (month) => month.textContent);
  await expect.poll(allowed).toEqual(["March", "April"]);
  expect(await commands.audit()).toEqual([]);
});

test("a far month is two short lists away", async () => {
  const onChange = vi.fn<(day: string) => void>();
  await render(<DateField label="Birthday" defaultValue="2027-03-31" onChange={onChange} />);
  await open();
  press(page.getByRole("button", { name: "2027", exact: true }));
  await expect.element(page.getByRole("option", { name: "2027" })).toHaveFocus();
  press(page.getByRole("option", { name: "1961" }));
  await expect.poll(focused).toBe("Friday, March 31, 1961");
  focus(page.getByRole("button", { name: "March", exact: true }));
  await type("{Enter}");
  await expect.element(page.getByRole("option", { name: "March" })).toHaveFocus();
  // Two columns, so one row up is January.
  await type("{ArrowUp}{ArrowRight}{Enter}");
  await expect.poll(focused).toBe("Tuesday, February 28, 1961");
  await type("{Enter}");
  expect(onChange.mock.calls).toEqual([["1961-02-28"]]);
});

test("Escape closes the list, then the calendar, then the dialog", async () => {
  await render(
    <Modal defaultOpened title="Record" {...instant}>
      <DateField label="Date" defaultValue="2027-03-13" />
    </Modal>,
  );
  await open();
  press(page.getByRole("button", { name: "2027", exact: true }));
  await expect.element(page.getByRole("option", { name: "2027" })).toHaveFocus();
  await type("{Escape}");
  await expect.element(page.getByRole("listbox")).not.toBeInTheDocument();
  await expect.element(page.getByRole("button", { name: "2027", exact: true })).toHaveFocus();
  await type("{Escape}");
  await gone();
  await expect.element(page.getByRole("dialog", { name: "Record" })).toBeVisible();
  await expect.element(opener()).toHaveFocus();
  await type("{Escape}");
  await expect.element(page.getByRole("dialog", { name: "Record" })).not.toBeInTheDocument();
});

test("typing goes on beside an open calendar, which follows", async () => {
  await render(<DateField label="Date" defaultValue="2027-03-13" />);
  await open();
  focus(part("Date month"));
  await type("7");
  await expect.poll(() => cell("July 13, 2027")?.getAttribute("aria-selected")).toBe("true");
  await expect.element(part("Date day")).toHaveFocus();
  // It closes once the reader goes on to another field.
  await render(<input aria-label="Next field" />);
  focus(page.getByLabelText("Next field"));
  await gone();
  expect(shownDate("Date")).toBe("2027-07-13");
});

test("arrows follow the direction of the page, and weeks start as in the locale", async () => {
  await render(<DateField label="Date" defaultValue="2027-03-13" />, { locale: "ar-EG", direction: "rtl" });
  press(page.getByRole("button", { name: "Calendar" }));
  await expect.poll(() => document.activeElement?.textContent).toBe("١٣");
  await type("{ArrowLeft}");
  await expect.poll(() => document.activeElement?.textContent).toBe("١٤");
  await expect.element(page.getByRole("columnheader").first()).toHaveAccessibleName("السبت");
  await type("{Home}");
  await expect.poll(() => document.activeElement?.textContent).toBe("١٣");
});

test("two months appear only where they fit", async () => {
  await page.viewport(1000, 800);
  await render(<DateRange label="Period" defaultValue={march} />);
  await open();
  expect(page.getByRole("grid").elements()).toHaveLength(2);
  // Every day of both months can be reached without turning the page.
  (cell("March 31, 2027") as HTMLElement).focus();
  press(page.getByRole("button", { name: "Next month" }));
  await expect.element(page.getByText("April 2027, May 2027")).toBeInTheDocument();
  // A page that is turned after the first day fills nothing until the reader points at another day.
  press(day("April 20, 2027"));
  await expect.poll(() => marked("data-chosen")).toEqual([20]);
  press(page.getByRole("button", { name: "Next month" }));
  await expect.element(page.getByText("May 2027, June 2027")).toBeInTheDocument();
  expect(marked("data-span")).toEqual([]);
  await page.viewport(400, 800);
  await expect.poll(() => page.getByRole("grid").elements().length).toBe(1);
  const panel = document.querySelector(".aq-calendar-panel")!.getBoundingClientRect();
  expect(panel.left).toBeGreaterThanOrEqual(0);
  expect(panel.right).toBeLessThanOrEqual(400);
  expect(await commands.audit()).toEqual([]);
});
