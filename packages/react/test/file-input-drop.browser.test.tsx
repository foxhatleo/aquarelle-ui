import "../src/styles/styles.css";
import type { DragEvent, ReactNode } from "react";
import { expect, test, vi } from "vitest";
import { page } from "vitest/browser";

import { FileInput } from "../src/index.js";
import { circledLabels } from "./circled.js";
import { carry, drag, drop } from "./drag.js";
import { render } from "./render.js";

const [march, april] = ["march.csv", "april.csv"].map((name) => new File(["1"], name, { type: "text/csv" })) as [
  File,
  File,
];
const report = new File(["1"], "report.pdf", { type: "application/pdf" });
const field = () => document.querySelector<HTMLElement>(".aq-input")!;
const names = (value: unknown) =>
  (Array.isArray(value) ? value : [value]).map((file) => (file as File | null)?.name ?? null);

test("a dropped file arrives like a chosen one, also in the form", async () => {
  const change = vi.fn();
  await render(
    <form>
      <FileInput label="Notes" name="notes" accept=".csv" onChange={change} />
    </form>,
  );
  expect(await drop(field(), march)).toBe(true);
  expect(change).toHaveBeenCalledTimes(1);
  expect(change.mock.calls[0]![0]).toBeInstanceOf(File);
  expect(field()).toHaveTextContent("march.csv");
  const sent = new FormData(document.querySelector("form")!).getAll("notes");
  expect(names(sent)).toEqual(["march.csv"]);
});

test("a field for one file takes none of several, because it cannot tell which one was meant", async () => {
  const change = vi.fn();
  await render(<FileInput label="Notes" onChange={change} />);
  await drop(field(), march, april);
  expect(change).not.toHaveBeenCalled();
  expect(field()).toHaveAccessibleDescription("This field takes one file.");
  await drop(field(), april);
  expect(names(change.mock.calls[0]![0])).toEqual(["april.csv"]);
  expect(field()).not.toHaveAccessibleDescription();
  expect(field()).not.toHaveAttribute("aria-invalid");
});

test("a field for several files takes those that match and names the others", async () => {
  const change = vi.fn();
  await render(<FileInput label="Notes" accept="text/csv" multiple onChange={change} />);
  await drop(field(), march, report, april);
  expect(change).toHaveBeenCalledTimes(1);
  expect(names(change.mock.calls[0]![0])).toEqual(["march.csv", "april.csv"]);
  expect(field()).toHaveTextContent("march.csv, april.csv");
  expect(field()).toHaveAccessibleDescription("File type not accepted: report.pdf");
});

test("the provider translates the messages, and the error of the application comes first", async () => {
  const { rerender } = await render(<FileInput label="1" accept=".csv" />, { labels: circledLabels });
  await drop(field(), report);
  expect(field()).toHaveAccessibleDescription(circledLabels.fileInput.wrongType("report.pdf"));
  await drop(field(), march, april);
  expect(field()).toHaveAccessibleDescription(circledLabels.fileInput.oneFile);
  await rerender(<FileInput label="1" accept=".csv" error="2" />);
  expect(field()).toHaveAccessibleDescription("2");
});

test("a form that starts again forgets the files that it refused", async () => {
  await render(
    <form>
      <FileInput label="Notes" accept=".csv" />
      <button type="reset">Reset</button>
    </form>,
  );
  await drop(field(), report);
  expect(field()).toHaveAttribute("aria-invalid", "true");
  await page.getByRole("button", { name: "Reset" }).click();
  await expect.element(field()).not.toHaveAttribute("aria-invalid");
  expect(field()).not.toHaveAccessibleDescription();
});

const off: Record<string, ReactNode> = {
  "a disabled field": <FileInput label="Notes" disabled />,
  "a read-only field": <FileInput label="Notes" readOnly />,
  "a field in a disabled fieldset": (
    <fieldset disabled>
      <FileInput label="Notes" />
    </fieldset>
  ),
};
for (const [name, show] of Object.entries(off))
  test(`${name} takes no file and still keeps the page`, async () => {
    await render(show);
    const data = carry(march);
    expect(await drag("dragenter", field(), data)).toBe(true);
    expect(await drag("dragover", field(), data)).toBe(true);
    expect(document.querySelector("[data-over]")).toBeNull();
    expect(await drag("drop", field(), data)).toBe(true);
    expect(field()).not.toHaveTextContent("march.csv");
  });

test("only files light the field up, until they leave or land", async () => {
  await render(<FileInput label="Notes" leftSection={<b>in</b>} />);
  const lit = () => document.querySelector("[data-over]") !== null;
  const text = new DataTransfer();
  text.setData("text/plain", "march");
  expect(await drag("dragover", field(), text)).toBe(false);
  expect(lit()).toBe(false);

  const rest = getComputedStyle(field()).backgroundColor;
  const data = carry(march);
  await drag("dragenter", field(), data);
  await expect.poll(() => getComputedStyle(field()).backgroundColor).not.toBe(rest);
  expect(getComputedStyle(field()).outline).toContain("2px");
  // Between two parts of the field the new one is entered first.
  const label = page.getByText("Notes").element();
  await drag("dragenter", label, data);
  await drag("dragleave", field(), data);
  expect(lit()).toBe(true);
  await drag("dragleave", label, data);
  expect(lit()).toBe(false);
  await drop(field(), march);
  expect(lit()).toBe(false);
});

test("an application that handles a drop by itself keeps it", async () => {
  const [own, change] = [vi.fn(), vi.fn()];
  await render(
    <FileInput
      label="Notes"
      onChange={change}
      wrapperProps={{
        onDrop: (event: DragEvent) => {
          event.preventDefault();
          own();
        },
      }}
    />,
  );
  await drop(field(), march);
  expect(own).toHaveBeenCalledTimes(1);
  expect(change).not.toHaveBeenCalled();
  expect(document.querySelector("[data-over]")).toBeNull();
});
