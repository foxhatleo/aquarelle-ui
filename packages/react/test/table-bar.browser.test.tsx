import { useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { expect, onTestFinished, test, vi } from "vitest";
import { commands, page, userEvent } from "vitest/browser";

import "../src/data/styles.css";
import { DataTable, type DataTableProps } from "../src/data/index.js";
import { ConfirmDialog } from "../src/feedback/index.js";
import { Button, Select, TextInput } from "../src/index.js";
import { render } from "./render.js";

const records = Array.from({ length: 40 }, (_, index) => ({ id: "R" + index, name: "Record " + index }));
type Row = (typeof records)[number];
const getId = (row: Row) => row.id;
const button = (name: string) => page.getByRole("button", { name, exact: true });
const box = (element: Element) => element.getBoundingClientRect();
const pick = (name: string) => page.getByRole("checkbox", { name: "Pick " + name, exact: true });
const bar = (container: HTMLElement) => container.querySelector<HTMLElement>(".aq-bulk")!;

interface RecordsProps {
  onOpen?: (id: string) => void;
  onSelect?: (ids: readonly string[]) => void;
  renderBulk?: DataTableProps<Row>["renderBulk"];
  /** Before and after the table, to scroll it into the middle of the page. */
  space?: number;
}
function Records({ onOpen = () => {}, onSelect = () => {}, renderBulk, space = 0 }: RecordsProps) {
  const [chosen, choose] = useState<readonly string[]>([]);
  return (
    <div style={{ paddingBlock: space }}>
      <DataTable
        caption="Records"
        rows={records}
        pageSize={records.length}
        getId={getId}
        rowLabel={(row) => "Pick " + row.name}
        columns={[
          {
            id: "name",
            label: "Name",
            value: (row) => row.name,
            // Whatever lies under the bar reacts to a stray tap.
            render: (row) => (
              <button style={{ width: "100%", height: 48 }} onClick={() => onOpen(row.id)}>
                {row.name}
              </button>
            ),
          },
        ]}
        selection={chosen}
        onSelectionChange={(ids) => {
          choose(ids);
          onSelect(ids);
        }}
        renderBulk={
          renderBulk ??
          ((_ids, clear) => (
            <Button size="xs" onClick={clear}>
              Archive selected
            </Button>
          ))
        }
      />
    </div>
  );
}

for (const width of [320, 375, 1000])
  test(`choosing the first of many rows brings the actions into view at ${width}px`, async () => {
    await page.viewport(width, 800);
    const { container } = await render(<Records />);
    const first = pick("Record 0");
    const top = box(first.element()).top;
    expect(getComputedStyle(bar(container)).position).toBe("static");
    await userEvent.click(first);
    await expect.element(button("Archive selected")).toBeInViewport({ ratio: 1 });
    expect(getComputedStyle(bar(container)).position).toBe("sticky");
    expect(Math.abs(box(bar(container)).bottom - 800.5)).toBeLessThanOrEqual(1);
    expect(box(first.element()).top).toBe(top);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width);
    if (width === 375) expect(await commands.audit()).toEqual([]);
    await userEvent.click(button("Clear selection"));
    expect(getComputedStyle(bar(container)).position).toBe("static");
  });

test("a short window keeps the actions below the rows", async () => {
  await page.viewport(800, 420);
  const { container } = await render(<Records />);
  await userEvent.click(pick("Record 0"));
  await expect.element(page.getByText("1 selected")).toBeInTheDocument();
  expect(getComputedStyle(bar(container)).position).toBe("static");
});

test("a focused row control stays above the actions", async () => {
  for (const width of [375, 1000]) {
    await page.viewport(width, 800);
    const { container, unmount } = await render(<Records />);
    pick("Record 0").element().focus();
    await userEvent.keyboard(" ");
    await expect.element(button("Archive selected")).toBeVisible();
    for (const { name } of records) {
      pick(name).element().focus();
      expect(box(pick(name).element()).bottom, name).toBeLessThanOrEqual(box(bar(container)).top);
    }
    await unmount();
  }
});

/** A real click in the middle of the target. The driver scrolls to its target first, so aim at a fixed marker instead. */
async function clickInPlace(target: Element) {
  const { left, top, width, height } = box(target);
  const marker = document.body.appendChild(document.createElement("div"));
  marker.style.cssText = `position:fixed;inset:${top}px auto auto ${left}px;width:${width}px;height:${height}px;pointer-events:none`;
  await userEvent.click(marker, { force: true });
  marker.remove();
}
for (const kind of ["Select", "TextInput", "label"] as const)
  test(`clicking a ${kind} in a low row does not scroll the page`, async () => {
    await page.viewport(1000, 800);
    const Field = ({ label }: { label: string }) =>
      kind === "Select" ? <Select aria-label={label} data={["Low", "High"]} /> : <TextInput label={label} />;
    const { container } = await render(
      <DataTable
        caption="Records"
        rows={records}
        pageSize={records.length}
        getId={getId}
        rowLabel={(row) => "Pick " + row.name}
        columns={[
          { id: "id", label: "Record", value: getId },
          { id: "level", label: "Level", value: getId, render: (row) => <Field label={"Level of " + row.id} /> },
        ]}
      />,
    );
    const fields = Array.from(container.querySelectorAll<HTMLElement>("tbody input:not([type=checkbox])"));
    window.scrollTo(0, 0);
    const low = fields.filter((field) => box(field).bottom > 660 && box(field).bottom < 795);
    expect(low.length).toBeGreaterThan(1);
    for (const field of low) {
      await clickInPlace(kind === "label" ? container.querySelector(`label[for="${field.id}"]`)! : field);
      await expect.element(field).toHaveFocus();
      if (kind === "Select") {
        await expect.element(page.getByRole("option", { name: "High" })).toBeVisible();
        await clickInPlace(page.getByRole("option", { name: "High" }).element());
        await expect.element(field).toHaveValue("High");
      } else {
        await userEvent.keyboard("5");
        await expect.element(field).toHaveValue("5");
      }
      expect(window.scrollY).toBe(0);
    }
    // The keyboard takes over from the pointer. The next controls down still come up from under the actions.
    await userEvent.keyboard("{Tab}");
    await expect.element(low.at(-1)!).not.toHaveFocus();
    expect(box(document.activeElement!).bottom).toBeLessThanOrEqual(641);
  });

/** The center of Clear selection can fall over the checkbox column. Aim inside both buttons. */
function placeOverRow(target: Element) {
  const row = box(document.querySelector("tbody button")!);
  const action = box(target);
  const x = (Math.max(action.left, row.left) + Math.min(action.right, row.right)) / 2;
  const covers = () => {
    const { top, height } = box(target);
    const under = document.elementsFromPoint(x, top + height / 2);
    return under.some((element) => element.matches("tbody button"));
  };
  for (let step = 0; step < 20 && !covers(); step++) window.scrollBy(0, 8);
  expect(covers()).toBe(true);
  return { x: x - action.left, y: action.height / 2 };
}
/** Two quick taps at one point. The second goes to whatever is there by then, as it would on a touch screen. */
async function doubleTap(target: Element, position?: { x: number; y: number }) {
  const { left, top, width, height } = box(target);
  const { x, y } = position ?? { x: width / 2, y: height / 2 };
  const point = { clientX: left + x, clientY: top + y, bubbles: true, cancelable: true };
  const tapped: Element[] = [];
  for (let tap = 0; tap < 2; tap++) {
    const hit = document.elementFromPoint(point.clientX, point.clientY)!;
    tapped.push(hit);
    // Phones report every tap as a first click.
    hit.dispatchEvent(new MouseEvent("click", { ...point, detail: 1 }));
    // Let React show the result of the first tap.
    await new Promise((resolve) => setTimeout(resolve));
  }
  return tapped;
}
for (const how of ["mouse", "touch"] as const)
  for (const [name, rest] of [
    ["Clear selection", 0],
    ["Archive selected", 0],
    ["Select all 40 matches", 40],
  ] as const)
    test(`a double tap on ${name} over a row does nothing else, by ${how}`, async () => {
      await page.viewport(375, 800);
      const onOpen = vi.fn();
      const onSelect = vi.fn();
      const { container } = await render(<Records onOpen={onOpen} onSelect={onSelect} />);
      await userEvent.click(pick("Record 0"));
      await expect.element(button(name)).toBeInViewport({ ratio: 1 });
      onSelect.mockClear();
      const position = placeOverRow(button(name).element());
      const scroll = window.scrollY;
      const target = button(name).element();
      if (how === "mouse") await userEvent.dblClick(button(name), { position });
      else {
        const [, second] = await doubleTap(target, position);
        if (!rest) expect(second!.closest("tbody button")).not.toBeNull();
      }
      expect(onSelect).toHaveBeenCalledOnce();
      expect(onOpen).not.toHaveBeenCalled();
      expect(container.querySelectorAll("tbody input:checked")).toHaveLength(rest);
      expect(window.scrollY).toBe(scroll);
      // A tap somewhere else works at once.
      pick("Record 1").element().scrollIntoView({ block: "center" });
      await userEvent.click(pick("Record 1"));
      expect(onSelect).toHaveBeenCalledTimes(2);
    });

test("the actions that appear under a double tap on a row do not react to it", async () => {
  await page.viewport(375, 800);
  const onSelect = vi.fn();
  const { container } = await render(<Records onSelect={onSelect} />);
  // Find where the bar will be, then tap the checkbox of the row that lies there.
  await userEvent.click(pick("Record 0"));
  const clear = box(button("Clear selection").element());
  button("Clear selection").element().focus();
  await userEvent.keyboard("{Enter}");
  const row = pick("Record 12").element();
  window.scrollBy(0, box(row).top - clear.top);
  onSelect.mockClear();
  const [first, second] = await doubleTap(row);
  expect(first).toBe(row);
  expect(second!.closest(".aq-bulk")).toBe(bar(container));
  expect(onSelect.mock.calls).toEqual([[["R12"]]]);
});

function Stepper({ name }: { name: string }) {
  const [value, set] = useState(0);
  return (
    <>
      <button onClick={() => set((n) => n + 1)}>More {name}</button>
      <button onClick={() => set((n) => n - 1)}>Less {name}</button>
      <output>
        {name} {value}
      </output>
    </>
  );
}
function Portaled({ children }: { children: ReactNode }) {
  return createPortal(
    <div style={{ position: "fixed", insetBlockStart: 0, zIndex: 5 }}>{children}</div>,
    document.body,
  );
}

test("quick repeated clicks keep working on one action and in content an action opens", async () => {
  await page.viewport(1000, 800);
  await render(
    <Records
      space={60}
      renderBulk={() => (
        <>
          <Stepper name="inline" />
          <Portaled>
            <Stepper name="floating" />
          </Portaled>
        </>
      )}
    />,
  );
  await userEvent.click(pick("Record 0"));
  await userEvent.tripleClick(button("More inline"));
  await expect.element(page.getByText("inline 3")).toBeVisible();
  await userEvent.tripleClick(button("More floating"));
  await userEvent.click(button("Less floating"));
  await expect.element(page.getByText("floating 2")).toBeVisible();
});

test("a second quick click reaches what an action opened under the pointer", async () => {
  await page.viewport(1000, 800);
  const onArchive = vi.fn();
  const onOpen = vi.fn();
  function Opener() {
    const [place, open] = useState<DOMRect>();
    return (
      <>
        <Button size="xs" onClick={(event) => open(box(event.currentTarget))}>
          Archive selected
        </Button>
        {place &&
          createPortal(
            <button
              style={{ position: "fixed", zIndex: 5, left: place.left, top: place.top, width: 200, height: 40 }}
              onClick={onArchive}
            >
              Archive now
            </button>,
            document.body,
          )}
      </>
    );
  }
  await render(<Records onOpen={onOpen} renderBulk={() => <Opener />} />);
  await userEvent.click(pick("Record 0"));
  await expect.element(button("Archive selected")).toBeInViewport({ ratio: 1 });
  const [first, second] = await doubleTap(button("Archive selected").element());
  expect(first!.closest(".aq-bulk")).not.toBeNull();
  expect(second).toBe(button("Archive now").element());
  expect(onArchive).toHaveBeenCalledOnce();
  expect(onOpen).not.toHaveBeenCalled();
});

const some = records.slice(0, 6);
const remote = {
  caption: "Records",
  getId,
  rowLabel: (row: Row) => "Pick " + row.name,
  columns: [{ id: "name", label: "Name", value: (row: Row) => row.name }],
  pageSize: 3,
  defaultSelection: ["R0"],
  renderBulk: () => <Button size="xs">Archive selected</Button>,
};

test("Select all stays in its place whatever the search finds", async () => {
  await page.viewport(1000, 800);
  const { container, rerender } = await render(<DataTable {...remote} result={{ rows: [] }} matchIds={[]} pending />);
  const place = () => {
    const buttons = Array.from(bar(container).querySelectorAll("button"));
    return buttons.map((item) => item.textContent!.replace(/ \d+ matches$/, ""));
  };
  const order = ["Clear selection", "Select all", "Archive selected"];
  expect(place()).toEqual(order);
  await rerender(<DataTable {...remote} result={{ rows: some.slice(0, 3), total: 6 }} matchIds={some.map(getId)} />);
  expect(place()).toEqual(order);
  const all = bar(container).querySelectorAll("button")[1]!;
  expect(all.getAttribute("data-variant")).toBe("default");
  await rerender(<DataTable {...remote} result={{ rows: some.slice(0, 2), total: 2 }} matchIds={["R0", "R1"]} />);
  expect(place()).toEqual(order);
  await rerender(<DataTable {...remote} result={{ rows: [], total: 0 }} matchIds={[]} />);
  expect(place()).toEqual(order);
  await expect.element(button("Select all")).toHaveAttribute("aria-disabled", "true");
  expect(bar(container).querySelectorAll("button")[1]).toBe(all);
});

for (const zoom of ["100%", "200%"])
  for (const width of [320, 375])
    test(`a new number moves neither selection button at ${width}px and ${zoom} text`, async () => {
      await page.viewport(width, 800);
      document.documentElement.style.fontSize = zoom;
      onTestFinished(() => void document.documentElement.style.removeProperty("font-size"));
      const show = (matchIds: string[]) => (
        // As much as a page and a card around the table take.
        <div style={{ padding: "calc(1.75rem + 1px)" }}>
          <DataTable {...remote} result={{ rows: some.slice(0, 3), total: 6 }} matchIds={matchIds} />
        </div>
      );
      const { container, rerender } = await render(show([]));
      const corners = () => {
        const { left, top } = box(bar(container));
        const buttons = Array.from(bar(container).querySelectorAll("button")).slice(0, 2);
        return buttons.map((item) => [box(item).left - left, box(item).top - top].map(Math.round));
      };
      const before = corners();
      for (const count of [6, 12_345]) {
        await rerender(show(Array.from({ length: count }, (_, index) => "R" + index)));
        expect(corners(), String(count)).toEqual(before);
        expect(document.documentElement.scrollWidth, String(count)).toBeLessThanOrEqual(width);
        for (const item of bar(container).querySelectorAll("button")) {
          expect(box(item).right).toBeLessThanOrEqual(box(bar(container)).right);
          // The label cuts off what does not fit.
          const label = item.querySelector(".aq-button-label")!;
          const range = document.createRange();
          range.selectNodeContents(label);
          expect(range.getBoundingClientRect().width, item.textContent!).toBeLessThanOrEqual(box(label).width + 0.5);
        }
      }
      // They share a line while both fit on it.
      expect(before[0]![1] === before[1]![1]).toBe(zoom === "100%");
    });

test("a selected row keeps the ordinary text color", async () => {
  const { container } = await render(<DataTable {...remote} rows={some} />);
  const [chosen, other] = Array.from(container.querySelectorAll("tbody tr"), (row) => getComputedStyle(row));
  expect(chosen!.color).toBe(other!.color);
  expect(chosen!.backgroundColor).not.toBe(other!.backgroundColor);
});

test("focus waits beside the selection while rows reload after a confirmation closes", async () => {
  function Reloading() {
    const [pending, load] = useState(false);
    return (
      <DataTable
        {...remote}
        result={{ rows: some.slice(0, 3), total: 6 }}
        matchIds={some.map(getId)}
        pending={pending}
        renderBulk={() => (
          <ConfirmDialog
            renderTrigger={(props) => <Button {...props}>Archive selected</Button>}
            title="Archive one record?"
            confirmLabel="Archive"
            onConfirm={() => load(true)}
          >
            It becomes read-only.
          </ConfirmDialog>
        )}
      />
    );
  }
  const { container } = await render(<Reloading />);
  await userEvent.click(button("Archive selected"));
  await userEvent.click(button("Archive"));
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
  await expect.element(page.getByRole("table")).toHaveAttribute("aria-busy", "true");
  await expect.element(bar(container).querySelector("output")).toHaveFocus();
});
