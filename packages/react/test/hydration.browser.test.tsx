import { Suspense, use, useState } from "react";
import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { Composer } from "../src/chat/index.js";
import { CollectionToolbar, DataTable, type Column } from "../src/data/index.js";
import { AsyncChoice, DateRange, type Choice, type Dates } from "../src/forms/index.js";
import { fillDate, part, shownDate } from "./dates.js";
import { render, serve } from "./render.js";

const message = () => page.getByRole("textbox", { name: "Message" });
const filter = () => page.getByRole("searchbox", { name: "Filter rows" });
const chat = { status: "idle", onSend: () => true, onStop: () => {}, onRetry: () => {} } as const;

interface Station {
  id: string;
  name: string;
}
const stations: Station[] = ["Alder", "Birch", "Cedar"].map((name) => ({ id: name, name }));
const columns: Column<Station>[] = [{ id: "name", label: "Name", value: (row) => row.name }];
const table = { caption: "Stations", columns, rows: stations, getId: (row: Station) => row.id };

for (const [initial, typed] of [
  ["", "Compare the tides"],
  // React puts a non-empty textarea default back before any effect can read the field.
  ["Compare", " the tides"],
] as const) {
  test(`a message typed before hydration can be sent after a ${initial ? "written" : "blank"} default`, async () => {
    const onDraftChange = vi.fn<(text: string) => void>();
    const onSend = vi.fn<(text: string) => boolean>(() => true);
    const { hydrate } = await serve(
      <Composer {...chat} defaultDraft={initial} onDraftChange={onDraftChange} onSend={onSend} />,
    );
    await userEvent.click(message());
    await userEvent.keyboard("{End}" + typed);
    await expect.element(message()).toHaveValue("Compare the tides");
    const errors = await hydrate();
    await expect.element(message()).toHaveValue("Compare the tides");
    await expect.element(message()).toHaveFocus();
    expect(onDraftChange.mock.calls).toEqual([["Compare the tides"]]);
    // The autosizing field that ships measures its text. Mantine swaps it for a plain one in its own test mode.
    expect((message().element() as HTMLElement).style.height).not.toBe("");
    await userEvent.keyboard("{Enter}");
    expect(onSend.mock.calls).toEqual([["Compare the tides"]]);
    expect(errors()).toEqual([]);
  });
}

test("the caret stays inside a written draft that was edited before hydration", async () => {
  const { hydrate } = await serve(<Composer {...chat} defaultDraft="Compare" />);
  await userEvent.click(message());
  await userEvent.keyboard("{End} the tides");
  (message().element() as HTMLTextAreaElement).setSelectionRange(0, 7, "backward");
  const errors = await hydrate();
  const { selectionStart, selectionEnd, selectionDirection } = message().element() as HTMLTextAreaElement;
  expect([selectionStart, selectionEnd, selectionDirection]).toEqual([0, 7, "backward"]);
  await userEvent.keyboard("Show");
  await expect.element(message()).toHaveValue("Show the tides");
  expect(errors()).toEqual([]);
});

test("text survives hydration that has to wait for a sibling and start again", async () => {
  const onDraftChange = vi.fn<(text: string) => void>();
  const onSearchChange = vi.fn<(term: string) => void>();
  let wait: Promise<void> | undefined;
  let release = () => {};
  function Late() {
    if (wait) use(wait);
    return <p>Late part</p>;
  }
  const { hydrate } = await serve(
    <Suspense>
      <Composer {...chat} defaultDraft="Compare" onDraftChange={onDraftChange} />
      <CollectionToolbar label="Filter rows" onSearchChange={onSearchChange} />
      <CollectionToolbar label="Filter tides" onSearchChange={onSearchChange} />
      <Late />
    </Suspense>,
  );
  const cleared = page.getByRole("searchbox", { name: "Filter tides" });
  await userEvent.fill(message(), "Compare the tides");
  await userEvent.fill(filter(), "Bir");
  await userEvent.fill(cleared, "Neap");
  wait = new Promise((resolve) => (release = resolve));
  const errors = await hydrate();
  expect(onDraftChange).not.toHaveBeenCalled();
  // Only the first attempt saw this text. It must not come back.
  await userEvent.clear(cleared);
  release();
  await expect.poll(() => onDraftChange.mock.calls).toEqual([["Compare the tides"]]);
  await expect.element(message()).toHaveValue("Compare the tides");
  await expect.element(filter()).toHaveValue("Bir");
  await expect.element(cleared).toHaveValue("");
  expect(onSearchChange.mock.calls).toEqual([["Bir"]]);
  expect(errors()).toEqual([]);
});

test("roots that share generated IDs do not report each other's text", async () => {
  const onSearchChange = vi.fn<(term: string) => void>();
  const field = <CollectionToolbar label="Filter rows" onSearchChange={onSearchChange} />;
  const roots = [await serve(field), await serve(field)] as const;
  const [first, second] = roots.map(({ container }) => container.querySelector("input")!) as [
    HTMLInputElement,
    HTMLInputElement,
  ];
  expect(second.id).toBe(first.id);
  await userEvent.fill(first, "private");
  await roots[1].hydrate();
  await roots[0].hydrate();
  expect(second.value).toBe("");
  expect(onSearchChange).not.toHaveBeenCalled();
});

test("a filter typed before hydration narrows the table", async () => {
  const onQueryChange = vi.fn<(query: unknown) => void>();
  const { hydrate } = await serve(
    <DataTable {...table} defaultQuery={{ page: 2, search: "", sort: null }} onQueryChange={onQueryChange} />,
  );
  await userEvent.type(filter(), "Bir");
  const errors = await hydrate();
  await expect.element(filter()).toHaveValue("Bir");
  await expect.element(filter()).toHaveFocus();
  await expect.element(page.getByText("1 result")).toBeVisible();
  await expect.element(page.getByRole("rowheader", { name: "Alder" })).not.toBeInTheDocument();
  expect(onQueryChange.mock.calls).toEqual([[{ page: 1, search: "Bir", sort: null }]]);
  expect(errors()).toEqual([]);
});

for (const accepts of [true, false]) {
  test(`an owner ${accepts ? "accepts" : "refuses"} text typed before hydration`, async () => {
    const onDraft = vi.fn<(text: string) => void>();
    const onSearch = vi.fn<(term: string) => void>();
    function Owner() {
      const [draft, setDraft] = useState("Owned draft");
      const [term, setTerm] = useState("Owned term");
      return (
        <>
          <Composer
            {...chat}
            draft={draft}
            onDraftChange={(next) => {
              onDraft(next);
              if (accepts) setDraft(next);
            }}
          />
          <CollectionToolbar
            label="Filter rows"
            search={term}
            onSearchChange={(next) => {
              onSearch(next);
              if (accepts) setTerm(next);
            }}
          />
        </>
      );
    }
    const { hydrate } = await serve(<Owner />);
    await userEvent.fill(message(), "Early draft");
    await userEvent.fill(filter(), "Early term");
    const errors = await hydrate();
    await expect.element(message()).toHaveValue(accepts ? "Early draft" : "Owned draft");
    await expect.element(filter()).toHaveValue(accepts ? "Early term" : "Owned term");
    expect(onDraft.mock.calls).toEqual([["Early draft"]]);
    expect(onSearch.mock.calls).toEqual([["Early term"]]);
    expect(errors()).toEqual([]);
  });
}

test("untouched fields keep their defaults and report nothing", async () => {
  const change = vi.fn<(value: unknown) => void>();
  const fields = (
    <>
      <Composer {...chat} defaultDraft="Saved draft" onDraftChange={change} />
      <CollectionToolbar label="Filter rows" defaultSearch="Saved term" onSearchChange={change} />
    </>
  );
  const { hydrate } = await serve(fields);
  const errors = await hydrate();
  await expect.element(message()).toHaveValue("Saved draft");
  await expect.element(filter()).toHaveValue("Saved term");
  expect(errors()).toEqual([]);
  expect(change).not.toHaveBeenCalled();
});

test("fields mounted in the browser report only what is typed into them", async () => {
  const change = vi.fn<(value: unknown) => void>();
  await render(
    <>
      <Composer {...chat} defaultDraft="Saved draft" onDraftChange={change} />
      <CollectionToolbar label="Filter rows" defaultSearch="Saved term" onSearchChange={change} />
    </>,
  );
  expect(change).not.toHaveBeenCalled();
  await userEvent.fill(message(), "New draft");
  await userEvent.fill(filter(), "New term");
  expect(change.mock.calls).toEqual([["New draft"], ["New term"]]);
});

const search = () => page.getByRole("searchbox", { name: "Search" });
const period: Dates = { start: "2026-01-02", end: "2026-01-31" };
const load = async (query: string): Promise<Choice[]> =>
  stations.filter((row) => row.name.includes(query)).map((row) => ({ value: row.id, label: row.name }));

test("dates changed before hydration arrive together and a reset still finds the defaults", async () => {
  const onChange = vi.fn<(dates: Dates) => void>();
  const { hydrate } = await serve(
    <form>
      <DateRange label="Period" defaultValue={period} onChange={onChange} />
      <button type="reset">Reset</button>
    </form>,
  );
  await fillDate("From", "2026-01-20");
  await fillDate("Through", "2026-02-10");
  const errors = await hydrate();
  await expect.poll(() => shownDate("From")).toBe("2026-01-20");
  expect(shownDate("Through")).toBe("2026-02-10");
  expect(onChange.mock.calls).toEqual([[{ start: "2026-01-20", end: "2026-02-10" }]]);
  await userEvent.click(page.getByRole("button", { name: "Reset" }));
  await expect.poll(() => shownDate("From")).toBe(period.start);
  expect(shownDate("Through")).toBe(period.end);
  expect(errors()).toEqual([]);
});

test("one date changed before hydration leaves the other alone", async () => {
  const onChange = vi.fn<(dates: Dates) => void>();
  const { hydrate } = await serve(<DateRange label="Period" defaultValue={period} onChange={onChange} />);
  await fillDate("Through", "2026-02-10");
  await hydrate();
  await expect.poll(() => shownDate("Through")).toBe("2026-02-10");
  expect(onChange.mock.calls).toEqual([[{ ...period, end: "2026-02-10" }]]);
});

test("parts typed before hydration count like those typed later", async () => {
  const onChange = vi.fn<(dates: Dates) => void>();
  const { hydrate } = await serve(<DateRange label="Period" defaultValue={period} onChange={onChange} />);
  // One date is changed in part, and the other loses a part.
  await userEvent.fill(part("From day"), "25");
  await userEvent.fill(part("Through year"), "");
  const errors = await hydrate();
  await expect.element(part("From day")).toHaveValue("25");
  await expect.element(part("Through month")).toHaveValue("01");
  await expect.element(part("Through year")).toHaveValue("");
  expect(onChange.mock.calls).toEqual([[{ start: "2026-01-25", end: "" }]]);
  expect(errors()).toEqual([]);
});

test("a server that writes periods in another way does not cost the reader what was typed", async () => {
  const write = Intl.DateTimeFormat.prototype.formatRange;
  // Such as a server with older language data.
  const older = vi.spyOn(Intl.DateTimeFormat.prototype, "formatRange").mockImplementation(function (
    this: Intl.DateTimeFormat,
    ...range
  ) {
    return write.apply(this, range).replaceAll(/\s/g, "_");
  });
  const { hydrate } = await serve(<DateRange label="Period" defaultValue={period} />);
  older.mockRestore();
  await fillDate("From", "2026-01-20");
  const errors = await hydrate();
  await expect.poll(() => shownDate("From")).toBe("2026-01-20");
  await expect
    .element(page.getByRole("button", { name: "Calendar" }))
    .toHaveAccessibleDescription(/^January 20\W+31, 2026$/);
  expect(errors()).toEqual([]);
});

test("a default that a date field cannot show is not mistaken for an edit", async () => {
  const onChange = vi.fn<(dates: Dates) => void>();
  const timed = { start: "2026-01-02T00:00", end: "" };
  const { hydrate } = await serve(<DateRange label="Period" defaultValue={timed} onChange={onChange} />);
  await hydrate();
  expect(shownDate("From")).toBe("");
  expect(onChange).not.toHaveBeenCalled();
});

test("a search typed before hydration loads matching choices", async () => {
  const onQueryChange = vi.fn<(query: string) => void>();
  const { hydrate } = await serve(<AsyncChoice label="Station" load={load} onQueryChange={onQueryChange} />);
  await userEvent.type(search(), "Bir");
  const errors = await hydrate();
  await expect.element(search()).toHaveValue("Bir");
  await expect.element(search()).toHaveFocus();
  await expect.element(page.getByRole("radio", { name: "Birch" })).toBeVisible();
  await expect.element(page.getByRole("radio", { name: "Alder" })).not.toBeInTheDocument();
  expect(onQueryChange.mock.calls).toEqual([["Bir"]]);
  expect(errors()).toEqual([]);
});

test("an owner refuses dates and a search typed before hydration", async () => {
  const onChange = vi.fn<(dates: Dates) => void>();
  const onQueryChange = vi.fn<(query: string) => void>();
  const { hydrate } = await serve(
    <>
      <DateRange label="Period" value={period} onChange={onChange} />
      <AsyncChoice label="Station" load={load} query="Ced" onQueryChange={onQueryChange} />
    </>,
  );
  await fillDate("From", "2026-01-20");
  await userEvent.fill(search(), "Bir");
  const errors = await hydrate();
  await expect.poll(() => shownDate("From")).toBe(period.start);
  await expect.element(search()).toHaveValue("Ced");
  await expect.element(page.getByRole("radio", { name: "Cedar" })).toBeVisible();
  expect(onChange.mock.calls).toEqual([[{ ...period, start: "2026-01-20" }]]);
  expect(onQueryChange.mock.calls).toEqual([["Bir"]]);
  expect(errors()).toEqual([]);
});

/** Another field that already uses an ID and holds text, like a form that is being replaced. */
async function occupy(...ids: string[]) {
  await render(ids.map((id) => <input key={id} id={id} aria-label={id} />));
  for (const id of ids) await userEvent.fill(page.getByLabelText(id), "Other text");
}

test("a supplied ID that changes after hydration does not report another field", async () => {
  const change = vi.fn<(value: unknown) => void>();
  const fields = (suffix: string) => (
    <>
      <DateRange label="Period" id={"dates" + suffix} defaultValue={period} onChange={change} />
      <AsyncChoice label="Station" id={"station" + suffix} load={load} onQueryChange={change} />
    </>
  );
  const { hydrate, rerender } = await serve(fields(""));
  await userEvent.fill(search(), "Bir");
  const errors = await hydrate();
  await occupy("dates-new", "station-new");
  await rerender(fields("-new"));
  await expect.element(search()).toHaveValue("Bir");
  await expect.element(search()).toHaveAttribute("id", "station-new");
  await expect.poll(() => shownDate("From")).toBe(period.start);
  expect(change.mock.calls).toEqual([["Bir"]]);
  expect(errors()).toEqual([]);
});

test("a field mounted in the browser ignores text in another field with its ID", async () => {
  const change = vi.fn<(value: unknown) => void>();
  await occupy("dates", "station");
  const { container } = await render(
    <>
      <DateRange label="Period" id="dates" defaultValue={period} onChange={change} />
      <AsyncChoice label="Station" id="station" load={load} onQueryChange={change} />
    </>,
  );
  expect([shownDate("From"), shownDate("Through")]).toEqual([period.start, period.end]);
  expect(container.querySelector<HTMLInputElement>("[type=search]")!.value).toBe("");
  expect(change).not.toHaveBeenCalled();
});

test("an empty ID leaves the search field with its name", async () => {
  await render(<AsyncChoice label="Station" id="" load={load} />);
  await expect.element(search()).toBeVisible();
});
