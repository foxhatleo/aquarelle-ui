import "../src/styles/styles.css";
import "../src/forms/styles.css";
import { useState } from "react";
import { expect, test, vi } from "vitest";
import { commands, page, userEvent } from "vitest/browser";

import { DateRange, type Dates } from "../src/forms/index.js";
import { complaint, fillDate, part, partsOfDate, shownDate } from "./dates.js";
import { render } from "./render.js";

const march: Dates = { start: "2027-03-13", end: "2027-03-15" };

test("a range moves later from its start and the end reports the invalid pair", async () => {
  const onChange = vi.fn<(dates: Dates) => void>();
  await render(<DateRange label="Period" defaultValue={march} onChange={onChange} />);
  await fillDate("From", "2027-03-20");
  expect(onChange.mock.calls).toEqual([[{ start: "2027-03-20", end: "2027-03-15" }]]);
  expect(complaint("From")).toBe("");
  await expect.poll(() => complaint("Through")).toBe("Choose March 20, 2027 or later.");
  await fillDate("Through", "2027-03-22");
  await expect.poll(() => complaint("Through")).toBe("");
});

test("both dates keep the limits of the business", async () => {
  await render(<DateRange label="Period" min="2027-03-01" max="2027-04-30" />);
  await fillDate("From", "2027-02-20");
  await expect.poll(() => complaint("From")).toBe("Choose March 1, 2027 or later.");
  // A start outside the limits does not loosen them for the end.
  await fillDate("Through", "2027-02-25");
  await expect.poll(() => complaint("Through")).toBe("Choose March 1, 2027 or later.");
  await fillDate("Through", "2027-05-01");
  await expect.poll(() => complaint("Through")).toBe("Choose April 30, 2027 or earlier.");
  await fillDate("From", "2027-03-13");
  await fillDate("Through", "2027-04-30");
  await expect.poll(() => complaint("From") + complaint("Through")).toBe("");
});

test("both dates share one box, one ring and one button", async () => {
  await render(<DateRange label="Period" defaultValue={march} description="Include travel days." />);
  const box = document.querySelector(".aq-input")!;
  expect(document.querySelectorAll(".aq-input")).toHaveLength(1);
  expect(page.getByRole("button").elements()).toHaveLength(1);
  await userEvent.click(part("Through day"));
  expect(getComputedStyle(box).outlineStyle).toBe("solid");
  // The part has a mark of its own instead of a second ring.
  const [chosen, other] = [part("Through day"), part("From day")].map((item) => getComputedStyle(item.element()));
  expect(chosen!.outlineStyle).toBe("none");
  expect(chosen!.backgroundColor).not.toBe(other!.backgroundColor);
  await expect.element(page.getByRole("group", { name: "Period" })).toHaveAccessibleDescription("Include travel days.");
  expect(await commands.audit()).toEqual([]);
});

test("the error marks the date that it is about", async () => {
  const { rerender } = await render(<DateRange label="Period" defaultValue={march} error="Too long" />);
  const marked = () =>
    ["From", "Through"].filter((name) =>
      partsOfDate(name)
        .elements()
        .every((field) => field.getAttribute("aria-invalid") === "true"),
    );
  expect(marked()).toEqual(["Through"]);
  await expect.element(part("Through day")).toHaveAccessibleDescription("Too long");
  await expect.element(part("From day")).not.toHaveAccessibleDescription();
  await rerender(<DateRange label="Period" defaultValue={march} error="Too long" errorField="start" />);
  expect(marked()).toEqual(["From"]);
  expect(page.getByText("Too long").elements()).toHaveLength(1);
  expect(await commands.audit()).toEqual([]);
});

test("a form gets both dates and nothing from a field that is off", async () => {
  const field = (disabled: boolean) => (
    <form>
      <DateRange label="Period" name="period" defaultValue={march} disabled={disabled} />
    </form>
  );
  const { rerender } = await render(field(false));
  const data = () => Object.fromEntries(new FormData(document.querySelector("form")!));
  expect(data()).toEqual({ "period.start": march.start, "period.end": march.end });
  await userEvent.fill(part("Through day"), "");
  await expect.poll(data).toEqual({ "period.start": march.start, "period.end": "" });
  await rerender(field(true));
  expect(data()).toEqual({});
});

test("the owner decides which dates are shown", async () => {
  const onChange = vi.fn<(dates: Dates) => void>();
  const { rerender } = await render(<DateRange label="Period" value={march} onChange={onChange} />);
  await fillDate("From", "2027-03-01");
  expect(onChange).toHaveBeenLastCalledWith({ ...march, start: "2027-03-01" });
  expect(shownDate("From")).toBe(march.start);
  // Clearing a part asks for an empty date, which the owner also refuses.
  await userEvent.fill(part("From day"), "");
  expect(onChange).toHaveBeenLastCalledWith({ ...march, start: "" });
  await expect.element(part("From day")).toHaveValue("13");
  await rerender(<DateRange label="Period" value={{ start: "2028-01-02", end: "" }} onChange={onChange} />);
  await expect.poll(() => shownDate("From")).toBe("2028-01-02");
  expect(shownDate("Through")).toBe("");
});

test("an unfinished date survives a change of the other one", async () => {
  function Owner() {
    const [dates, set] = useState<Dates>({ start: "", end: "" });
    return <DateRange label="Period" value={dates} onChange={set} />;
  }
  await render(<Owner />);
  await userEvent.fill(part("From month"), "3");
  await fillDate("Through", "2027-03-20");
  await expect.element(part("From month")).toHaveValue("03");
  expect(shownDate("Through")).toBe("2027-03-20");
});
