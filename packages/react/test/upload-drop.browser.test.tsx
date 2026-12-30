import "../src/styles/styles.css";
import "../src/forms/styles.css";
import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { UploadQueue, useUploads, type Upload } from "../src/forms/index.js";
import { carry, drag, drop } from "./drag.js";
import { render } from "./render.js";

const picker = () => document.querySelector<HTMLInputElement>("input[type=file]")!;
const area = () => document.querySelector<HTMLElement>(".aq-upload-area")!;
const row = (name: string) => page.getByRole("listitem").filter({ hasText: name });
const button = (name: string) => page.getByRole("button", { name, exact: true });
const file = (name: string, content = "1", type = "text/csv") => new File([content], name, { type });
const report = file("report.pdf", "1", "application/pdf");
const done: Upload = async () => {};
/** Transfers that go on until they are stopped. */
function endless() {
  const signals: AbortSignal[] = [];
  const upload: Upload = (_, { signal }) => {
    signals.push(signal);
    return new Promise(() => {});
  };
  return { signals, upload };
}

test("dropped files join the queue, and those that do not belong there say why", async () => {
  const upload = vi.fn(done);
  await render(
    <UploadQueue
      label="Photos"
      accept=".csv"
      upload={upload}
      validate={({ size }) => (size ? undefined : "This file is empty.")}
    />,
  );
  expect(await drop(area(), file("march.csv"), report, file("empty.csv", ""))).toBe(true);
  await expect.element(row("march.csv")).toMatchTextContent(/Complete/);
  await expect.element(row("report.pdf")).toMatchTextContent(/File type not accepted/);
  await expect.element(row("empty.csv")).toMatchTextContent(/This file is empty\./);
  // The order of the system stays, and only the good one was sent.
  expect(
    page
      .getByRole("listitem")
      .elements()
      .map((item) => item.querySelector("bdi")!.textContent),
  ).toEqual(["march.csv", "report.pdf", "empty.csv"]);
  expect(upload.mock.calls.map(([{ name }]) => name)).toEqual(["march.csv"]);
  // The same file would be refused again.
  await expect.element(button("Retry report.pdf")).not.toBeInTheDocument();
  await userEvent.click(button("Remove report.pdf"));
  await expect.element(row("report.pdf")).not.toBeInTheDocument();
});

test("useUploads refuses the same files, and the list below the picker takes a drop too", async () => {
  function Screen() {
    return <UploadQueue label="Photos" accept="text/csv" {...useUploads(done)} />;
  }
  await render(<Screen />);
  await drop(area(), report);
  await expect.element(row("report.pdf")).toMatchTextContent(/File type not accepted/);
  await expect.element(page.getByRole("status")).toHaveTextContent("report.pdf: File type not accepted");
  await drop(row("report.pdf").element(), file("march.csv"));
  await expect.element(row("march.csv")).toMatchTextContent(/Complete/);
});

test("a picked file is not refused for its type, because the picker lets people choose any", async () => {
  await render(<UploadQueue label="Photos" upload={done} />);
  await userEvent.upload(page.getByLabelText("Add files"), report);
  await expect.element(row("report.pdf")).toMatchTextContent(/Complete/);
});

test("the drop area lights up while files are over any part of the queue", async () => {
  await render(<UploadQueue label="Photos" upload={done} />);
  const look = () => {
    const { backgroundColor, outlineStyle, outlineWidth } = getComputedStyle(area());
    return [backgroundColor, outlineStyle, outlineWidth].join(" ");
  };
  const rest = look();
  const data = carry(file("march.csv"));
  await drag("dragenter", page.getByText("Photos").element(), data);
  expect(look()).not.toBe(rest);
  expect(look()).toMatch(/solid 2px$/);
  await drag("dragleave", page.getByText("Photos").element(), data);
  expect(look()).toBe(rest);
});

for (const [name, wrap] of [
  ["a disabled queue", false],
  ["a queue in a disabled fieldset", true],
] as const)
  test(`${name} takes no file and still keeps the page`, async () => {
    // Wide enough for the hint.
    await page.viewport(800, 800);
    const upload = vi.fn(done);
    const queue = <UploadQueue label="Photos" upload={upload} disabled={!wrap} />;
    await render(wrap ? <fieldset disabled>{queue}</fieldset> : queue);
    const data = carry(file("march.csv"));
    expect(await drag("dragover", picker(), data)).toBe(true);
    expect(document.querySelector("[data-over]")).toBeNull();
    expect(await drag("drop", picker(), data)).toBe(true);
    expect(upload).not.toHaveBeenCalled();
    // Nor does it offer to.
    expect(page.getByText("or drop them here").element().checkVisibility()).toBe(false);
    expect(page.getByRole("listitem").elements()).toHaveLength(0);
  });

test("a file that has not reported anything has a bar without a value, and then one with it", async () => {
  let arrive: ((percent: number) => void) | undefined;
  await render(<UploadQueue label="Photos" upload={(_, options) => new Promise(() => (arrive = options.report))} />);
  await userEvent.upload(page.getByLabelText("Add files"), file("march.csv"));
  const bar = page.getByRole("progressbar", { name: "march.csv" });
  await expect.element(bar).not.toHaveAttribute("aria-valuenow");
  await expect.poll(() => arrive).toBeDefined();
  arrive!(40);
  await expect.element(bar).toHaveAttribute("aria-valuenow", "40");
});

test("Clear all is there while there are files, stops them and leaves the focus on the picker", async () => {
  const { signals, upload } = endless();
  await render(<UploadQueue label="Photos" upload={upload} />);
  await expect.element(button("Clear all")).not.toBeInTheDocument();
  await userEvent.upload(page.getByLabelText("Add files"), [file("march.csv"), file("april.csv")]);
  await expect.poll(() => signals.length).toBe(2);
  await expect.element(button("Clear all")).toHaveAccessibleDescription("Photos");
  await userEvent.click(button("Clear all"));
  expect(signals.map(({ aborted }) => aborted)).toEqual([true, true]);
  await expect.element(page.getByRole("listitem")).not.toBeInTheDocument();
  await expect.element(button("Clear all")).not.toBeInTheDocument();
  expect(document.activeElement).toBe(picker());
});
