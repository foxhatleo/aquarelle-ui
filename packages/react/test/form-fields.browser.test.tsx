import "../src/styles/styles.css";
import "../src/forms/styles.css";
import type { ReactNode, SubmitEvent } from "react";
import { expect, test, vi } from "vitest";
import { commands, page, userEvent } from "vitest/browser";

import {
  AsyncChoice,
  DateRange,
  UploadQueue,
  type Choice,
  type UploadItem,
  type UploadStatus,
} from "../src/forms/index.js";
import { Button, Tabs, TextInput } from "../src/index.js";
import { fillDate } from "./dates.js";
import { render } from "./render.js";

const stations: Choice[] = ["North Jetty", "South Pier"].map((label) => ({ value: label, label }));
const load = async (term: string) => stations.filter(({ label }) => label.toLowerCase().includes(term));
const noop = () => {};
const actions = { onAdd: noop, onCancel: noop, onRetry: noop, onRemove: noop, onReset: noop };
const file = (name: string) => new File(["1"], name);
const item = (status: UploadStatus, more?: Partial<UploadItem>): UploadItem => ({
  id: status,
  file: file(status + ".csv"),
  status,
  progress: 0,
  ...more,
});
const search = () => page.getByRole("searchbox");
const picker = () => document.querySelector<HTMLInputElement>("input[type=file]")!;
const looks = (element: Element) => {
  const { backgroundColor, color, borderColor, cursor } = getComputedStyle(element);
  return { backgroundColor, color, borderColor, cursor };
};

/** A form that reports whether the browser lets it through. */
async function form(children: ReactNode) {
  const submit = vi.fn((event: SubmitEvent) => event.preventDefault());
  const show = (next: ReactNode) => (
    <form onSubmit={submit}>
      {next}
      <button type="submit">Send</button>
    </form>
  );
  const { rerender } = await render(show(children));
  const passes = async () => {
    submit.mockClear();
    await userEvent.click(page.getByRole("button", { name: "Send" }));
    return submit.mock.calls.length > 0;
  };
  return { passes, rerender: (next: ReactNode) => rerender(show(next)) };
}

test("each field shows that it is required and describes itself", async () => {
  const shared = { required: true, description: "Ask the harbour office." } as const;
  await render(
    <>
      <TextInput label="Name" {...shared} />
      <DateRange label="Period" {...shared} />
      <AsyncChoice label="Station" load={load} error="Select a station" {...shared} />
      <UploadQueue label="Photos" upload={async () => {}} error="Add a photo" {...shared} />
    </>,
  );
  const labels = Array.from(document.querySelectorAll(".aq-field-label"));
  const asterisk = (label: string) =>
    labels.find(({ textContent }) => textContent.startsWith(label))!.querySelector("[aria-hidden]")?.textContent;
  expect(asterisk("Name")).toMatch(/\*/);
  for (const label of ["Period", "Station", "Photos"]) expect(asterisk(label)).toBe(asterisk("Name"));
  await expect
    .element(page.getByRole("group", { name: "Period" }))
    .toHaveAccessibleDescription("Ask the harbour office.");
  const group = page.getByRole("radiogroup", { name: "Station" });
  await expect.element(group).toHaveAccessibleDescription("Select a station Ask the harbour office.");
  await expect.element(group).toHaveAttribute("aria-required", "true");
  expect(picker()).toHaveAccessibleDescription("Add a photo Ask the harbour office.");

  // A description stays as far from the field below it as in a text field.
  for (const help of page.getByText("Ask the harbour office.").elements()) {
    const next = help.nextElementSibling!;
    expect(next.getBoundingClientRect().top - help.getBoundingClientRect().bottom).toBeCloseTo(8, 0);
  }
  expect(await commands.audit()).toEqual([]);
});

test("a required period needs both dates", async () => {
  const { passes } = await form(<DateRange label="Period" required />);
  expect(await passes()).toBe(false);
  await fillDate("From", "2027-03-01");
  expect(await passes()).toBe(false);
  await fillDate("Through", "2027-03-02");
  expect(await passes()).toBe(true);
});

test("a required choice blocks the form whatever the search shows", async () => {
  let answer: (term: string) => Promise<Choice[]> = () => new Promise(noop);
  const { passes } = await form(<AsyncChoice label="Station" required debounce={0} load={(term) => answer(term)} />);
  const status = page.getByRole("status");
  await expect.element(status).toHaveTextContent("Loading…");
  expect(await passes()).toBe(false);
  await expect.element(search()).toHaveFocus();

  answer = async () => {
    throw Error("offline");
  };
  await userEvent.fill(search(), "a");
  await expect.element(status).toHaveTextContent("Could not load choices.");
  expect(await passes()).toBe(false);

  answer = async () => [];
  await userEvent.fill(search(), "b");
  await expect.element(status).toHaveTextContent("No matches");
  expect(await passes()).toBe(false);

  answer = load;
  await userEvent.fill(search(), "");
  await expect.element(status).toHaveTextContent("2 choices");
  expect(await passes()).toBe(false);
  // Dismiss Firefox's native validation message before it can cover the next test's first choice.
  await userEvent.keyboard("{Tab}");
});

test("a selection satisfies a required choice, also while the search leaves it out", async () => {
  const field = (props = {}) => (
    <AsyncChoice label="Station" name="station" required debounce={0} load={load} {...props} />
  );
  const { passes, rerender } = await form(field());
  await rerender(field({ labels: { required: "Station wählen" } }));
  expect((search().element() as HTMLInputElement).validationMessage).toBe("Station wählen");

  await userEvent.click(page.getByRole("radio", { name: "North Jetty" }));
  expect(await passes()).toBe(true);
  // An empty choice would be invalid, so there is nothing to clear.
  await expect.element(page.getByRole("button", { name: "Clear selection" })).not.toBeInTheDocument();
  await userEvent.fill(search(), "south");
  await expect.element(page.getByRole("radio", { name: "North Jetty" })).not.toBeInTheDocument();
  expect(await passes()).toBe(true);
  await rerender(field({ value: null }));
  expect(await passes()).toBe(false);
  await rerender(field({ value: null, required: false }));
  expect(await passes()).toBe(true);
});

test("only files that are or can still be uploaded satisfy a required queue", async () => {
  const queue = (...items: UploadItem[]) => <UploadQueue label="Photos" required items={items} {...actions} />;
  const { passes, rerender } = await form(queue());
  expect(await passes()).toBe(false);
  for (const status of ["queued", "uploading", "complete"] as const) {
    await rerender(queue(item("failed"), item(status)));
    expect(await passes()).toBe(true);
  }
  await rerender(queue(item("failed"), item("cancelled"), item("failed", { id: "x", validationError: "Empty file" })));
  expect(await passes()).toBe(false);
});

for (const [name, wrap] of [
  ["the disabled prop", (show: (disabled?: boolean) => ReactNode) => show(true)],
  ["a disabled fieldset", (show: (disabled?: boolean) => ReactNode) => <fieldset disabled>{show()}</fieldset>],
] as const) {
  test(`${name} covers inputs, actions and the submitted value`, async () => {
    await render(
      <form>
        {wrap((disabled) => {
          const props = disabled ? { disabled } : {};
          return (
            <>
              <DateRange label="Period" name="period" {...props} />
              <AsyncChoice
                label="Station"
                name="station"
                defaultValue="elsewhere"
                load={load}
                limit={1}
                required
                {...props}
              />
              <UploadQueue
                label="Photos"
                required
                items={[item("failed"), item("uploading")]}
                {...actions}
                {...props}
              />
              <Button variant="default" {...props}>
                Reference
              </Button>
            </>
          );
        })}
      </form>,
    );
    await expect.element(page.getByRole("radio")).toBeVisible();
    const controls = document.querySelectorAll("form :is(input, button)");
    expect(controls.length).toBeGreaterThan(9);
    for (const control of controls) expect(control.matches(":disabled")).toBe(true);
    const data = new FormData(document.querySelector("form")!);
    expect(Array.from(data.keys())).toEqual([]);
    expect(document.querySelector("form")!.checkValidity()).toBe(true);
    expect(looks(document.querySelector(".aq-upload-picker")!)).toEqual(
      looks(page.getByRole("button", { name: "Reference" }).element()),
    );
    expect(getComputedStyle(picker()).cursor).toBe("not-allowed");
  });
}

test("an application hears about every change of the files, also while a tab hides the queue", async () => {
  const heard: string[][] = [];
  let finish = noop;
  const queue = (
    <UploadQueue
      label="Photos"
      upload={() => new Promise<void>((resolve) => (finish = resolve))}
      validate={({ size }) => (size ? undefined : "Empty file")}
      onItemsChange={(items) => heard.push(items.map(({ file: { name }, status }) => `${name} ${status}`))}
    />
  );
  const { rerender } = await render(
    <Tabs defaultValue="photos">
      <Tabs.List>
        <Tabs.Tab value="photos">Photos tab</Tabs.Tab>
        <Tabs.Tab value="notes">Notes tab</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="photos">{queue}</Tabs.Panel>
      <Tabs.Panel value="notes">Notes</Tabs.Panel>
    </Tabs>,
  );
  expect(heard).toEqual([]);
  await userEvent.upload(page.getByLabelText("Add files"), file("a.jpg"));
  await expect.poll(() => heard.at(-1)).toEqual(["a.jpg uploading"]);
  await userEvent.click(page.getByRole("tab", { name: "Notes tab" }));
  finish();
  await expect.poll(() => heard.at(-1)).toEqual(["a.jpg complete"]);
  await userEvent.click(page.getByRole("tab", { name: "Photos tab" }));
  await userEvent.click(page.getByRole("button", { name: "Remove a.jpg" }));
  await expect.poll(() => heard.at(-1)).toEqual([]);
  const calls = heard.length;
  await rerender(null);
  await new Promise((done) => setTimeout(done, 0));
  expect(heard).toHaveLength(calls);
});
