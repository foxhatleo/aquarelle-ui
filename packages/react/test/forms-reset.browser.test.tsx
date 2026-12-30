import type { SubmitEventHandler } from "react";
import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { AsyncChoice, DateRange, SaveBar, UploadQueue } from "../src/forms/index.js";
import { Tabs } from "../src/index.js";
import { fillDate, shownDate } from "./dates.js";
import { render } from "./render.js";

const stations = [
  { value: "north", label: "North" },
  { value: "south", label: "South" },
];
function Fields() {
  return (
    <>
      <DateRange label="Period" defaultValue={{ start: "2027-01-01", end: "2027-01-31" }} />
      <AsyncChoice label="Station" defaultValue="north" load={async () => stations} />
    </>
  );
}
const station = (name: string) => page.getByRole("radio", { name });
const reset = () => page.getByRole("button", { name: "Reset", exact: true });
async function edit() {
  await fillDate("From", "2027-01-05");
  await userEvent.click(station("South"));
}
async function expectEdited(edited: boolean) {
  await expect.poll(() => shownDate("From")).toBe(edited ? "2027-01-05" : "2027-01-01");
  await expect.element(station("South")).toHaveProperty("checked", edited);
  await expect.element(station("North")).toHaveProperty("checked", !edited);
}

// form.reset() from a script leaves the call stack occupied and hides ordering faults, so use the real button.
for (const [method, press] of [
  ["pointer", () => userEvent.click(reset())],
  [
    "keyboard",
    async () => {
      (reset().element() as HTMLElement).focus();
      await userEvent.keyboard("{Enter}");
    },
  ],
] as const) {
  test(`a reset by ${method} clears every field only when the form allows it`, async () => {
    const signals: AbortSignal[] = [];
    let allow = false;
    const onReset = vi.fn<SubmitEventHandler<HTMLFormElement>>((event) => {
      if (!allow) event.preventDefault();
    });
    await render(
      <form onReset={onReset}>
        <Fields />
        <UploadQueue
          label="Photos"
          upload={(_, { signal }) => {
            signals.push(signal);
            return new Promise(() => {});
          }}
        />
        <SaveBar />
      </form>,
    );
    await edit();
    await userEvent.upload(page.getByLabelText("Add files"), new File(["a"], "a.txt"));
    await expect.poll(() => signals.length).toBe(1);

    await press();
    await expect.poll(() => onReset.mock.calls.length).toBe(1);
    // The fields answer in a task after the event. Let one pass before checking that nothing changed.
    await new Promise((done) => setTimeout(done, 0));
    expect(signals[0]!.aborted).toBe(false);
    await expect.element(page.getByRole("progressbar", { name: "a.txt" })).toBeVisible();
    await expectEdited(true);

    allow = true;
    await press();
    await expectEdited(false);
    await expect.element(page.getByRole("progressbar")).not.toBeInTheDocument();
    expect(signals[0]!.aborted).toBe(true);
  });
}

const noop = () => {};
function Panels({ queue, onReset }: { queue: boolean; onReset: () => void }) {
  return (
    <form>
      <Tabs defaultValue="survey">
        <Tabs.List>
          <Tabs.Tab value="survey">Survey</Tabs.Tab>
          <Tabs.Tab value="notes">Notes</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="survey">
          <Fields />
          {queue && (
            <UploadQueue label="Photos" items={[]} onAdd={noop} onCancel={noop} onRetry={noop} onReset={onReset} />
          )}
        </Tabs.Panel>
        <Tabs.Panel value="notes">Notes panel</Tabs.Panel>
      </Tabs>
      <SaveBar />
    </form>
  );
}
const open = (name: string) => userEvent.click(page.getByRole("tab", { name }));

test("a reset reaches fields that a tab hides, once each and until they are removed", async () => {
  const onReset = vi.fn();
  const { rerender } = await render(<Panels queue onReset={onReset} />);
  await edit();
  await open("Notes");
  await userEvent.click(reset());
  await expect.poll(() => onReset.mock.calls.length).toBe(1);
  await open("Survey");
  await expectEdited(false);

  // Showing the panel again must not attach a second listener.
  await edit();
  await userEvent.click(reset());
  await expectEdited(false);
  expect(onReset).toHaveBeenCalledTimes(2);

  await open("Notes");
  await rerender(<Panels queue={false} onReset={onReset} />);
  await userEvent.click(reset());
  await open("Survey");
  await expectEdited(false);
  expect(onReset).toHaveBeenCalledTimes(2);
});
