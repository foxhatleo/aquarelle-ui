import "../src/styles/styles.css";
import "../src/forms/styles.css";
import type { SubmitEvent } from "react";
import { expect, test, vi } from "vitest";
import { commands, page, userEvent } from "vitest/browser";

import { DateField } from "../src/forms/index.js";
import { Button } from "../src/index.js";
import { complaint, fillDate, focus, part, partsOfDate, press, shownDate } from "./dates.js";
import { render } from "./render.js";

const type = (keys: string) => userEvent.keyboard(keys);
const values = () =>
  partsOfDate("Date")
    .elements()
    .map((field) => (field as HTMLInputElement).value);

test("digits fill one part after the other, and the application gets a complete day", async () => {
  const onChange = vi.fn<(day: string) => void>();
  await render(<DateField label="Date" onChange={onChange} />);
  focus(part("Date month"));
  // No month starts with a 4, so one digit is enough.
  await type("413");
  await expect.element(part("Date year")).toHaveFocus();
  expect(onChange).not.toHaveBeenCalled();
  await type("2027");
  await expect.element(part("Date year")).toHaveFocus();
  expect(onChange.mock.calls).toEqual([["2027-04-13"]]);
  expect(values()).toEqual(["04", "13", "2027"]);
  // The next digit starts the chosen part again.
  await type("{ArrowLeft}2");
  await expect.element(part("Date day")).toHaveFocus();
  await type("8");
  expect(onChange.mock.calls.slice(1)).toEqual([["2027-04-02"], ["2027-04-28"]]);
});

test("signs, arrows and Backspace move between the parts", async () => {
  await render(<DateField label="Date" />);
  focus(part("Date month"));
  // A sign without a number before it stays where it is.
  await type("/1/");
  await expect.element(part("Date day")).toHaveFocus();
  await type("{Backspace}");
  await expect.element(part("Date month")).toHaveFocus();
  await type("{ArrowRight}{ArrowRight}{ArrowRight}");
  await expect.element(part("Date year")).toHaveFocus();
  // The year completes itself when the reader leaves it.
  await type("27");
  focus(part("Date month"));
  await expect.element(part("Date year")).toHaveValue("2027");
  await type("{ArrowDown}");
  await expect.element(part("Date month")).toHaveValue("12");
  await type("{ArrowUp}{ArrowUp}");
  await expect.element(part("Date month")).toHaveValue("02");
  await expect.element(part("Date month")).toHaveAttribute("aria-valuetext", "February");
});

test("letters change nothing, and a pasted date fills every part", async () => {
  const onChange = vi.fn<(day: string) => void>();
  await render(<DateField label="Date" defaultValue="2027-03-13" onChange={onChange} />);
  focus(part("Date day"));
  await type("x");
  expect(values()).toEqual(["03", "13", "2027"]);
  await userEvent.fill(part("Date day"), "12/24/2028");
  expect(values()).toEqual(["12", "24", "2028"]);
  expect(onChange.mock.calls).toEqual([["2028-12-24"]]);
});

test("a press beside the numbers and on the label reaches the closest part", async () => {
  await render(<DateField label="Date" defaultValue="2027-03-13" />);
  await userEvent.click(document.querySelector<HTMLElement>(".aq-input")!);
  await expect.element(part("Date year")).toHaveFocus();
  await userEvent.click(page.getByText("Date", { exact: true }));
  await expect.element(part("Date month")).toHaveFocus();
});

test("a form waits for a complete day that exists and is allowed", async () => {
  const submit = vi.fn((event: SubmitEvent) => event.preventDefault());
  await render(
    <form onSubmit={submit}>
      <DateField label="Date" min="2027-03-05" max="2027-03-28" />
      <Button type="submit">Send</Button>
    </form>,
  );
  const send = async () => {
    submit.mockClear();
    press(page.getByRole("button", { name: "Send" }));
    return submit.mock.calls.length > 0;
  };
  // An optional date may stay empty, but not half filled.
  expect(await send()).toBe(true);
  await userEvent.fill(part("Date month"), "2");
  expect(await send()).toBe(false);
  await expect.element(part("Date day")).toHaveFocus();
  await type("302027");
  await expect.poll(() => complaint("Date")).toBe("This date does not exist.");
  expect(await send()).toBe(false);
  await fillDate("Date", "2027-03-04");
  await expect.poll(() => complaint("Date")).toBe("Choose March 5, 2027 or later.");
  await fillDate("Date", "2027-03-29");
  await expect.poll(() => complaint("Date")).toBe("Choose March 28, 2027 or earlier.");
  expect(await send()).toBe(false);
  await fillDate("Date", "2027-03-28");
  expect(await send()).toBe(true);
});

test("a reset also clears a date that was only begun", async () => {
  await render(
    <form>
      <DateField label="Date" name="day" />
      <button type="reset">Reset</button>
    </form>,
  );
  await userEvent.fill(part("Date month"), "2");
  press(page.getByRole("button", { name: "Reset" }));
  await expect.poll(values).toEqual(["", "", ""]);
});

for (const [locale, direction, names, text] of [
  ["de", "ltr", ["Tag", "Monat", "Jahr"], ["13", "03", "2027"]],
  ["ar-EG", "rtl", ["يوم", "الشهر", "السنة"], ["١٣", "٠٣", "٢٠٢٧"]],
  ["ja", "ltr", ["年", "月", "日"], ["2027", "03", "13"]],
] as const)
  test(`${locale} decides the order, the names and the digits`, async () => {
    const onChange = vi.fn<(day: string) => void>();
    await render(<DateField label="Date" defaultValue="2027-03-13" onChange={onChange} />, { locale, direction });
    expect(
      partsOfDate("Date")
        .elements()
        .map((field) => field.getAttribute("aria-label")),
    ).toEqual(names);
    expect(values()).toEqual(text);
    const left = partsOfDate("Date")
      .elements()
      .map((field) => field.getBoundingClientRect().left);
    expect(left).toEqual(left.toSorted((a, b) => (direction === "rtl" ? b - a : a - b)));
    // Any digits are read, and an arrow moves the way it points.
    const last = partsOfDate("Date").last();
    focus(partsOfDate("Date").first());
    await type(direction === "rtl" ? "{ArrowLeft}{ArrowLeft}" : "{ArrowRight}{ArrowRight}");
    await expect.element(last).toHaveFocus();
    await userEvent.fill(last, locale === "ja" ? "１４" : locale === "ar-EG" ? "٢٠٢٨" : "2028");
    expect(onChange).toHaveBeenLastCalledWith(locale === "ja" ? "2027-03-14" : "2028-03-13");
    expect(await commands.audit()).toEqual([]);
  });

test("an input method finishes its digits before the field reads them", async () => {
  await render(<DateField label="Date" />, { locale: "ja" });
  const field = partsOfDate("Date").nth(1).element() as HTMLInputElement;
  field.focus();
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  const compose = (text: string) => {
    set.call(field, text);
    field.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true, data: text }));
  };
  field.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
  compose("１");
  await expect.poll(() => field.value).toBe("１");
  compose("１２");
  field.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true, data: "１２" }));
  await expect.poll(() => field.value).toBe("12");
});

test("no engine opens a popup of its own", async () => {
  await render(<DateField label="Date" defaultValue="2027-03-13" />);
  // Browsers have one for these types only.
  for (const field of partsOfDate("Date").elements()) expect((field as HTMLInputElement).type).toBe("text");
  expect(shownDate("Date")).toBe("2027-03-13");
});
