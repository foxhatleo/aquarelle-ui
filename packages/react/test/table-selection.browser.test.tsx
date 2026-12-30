import { useState, type ReactNode } from "react";
import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import "../src/data/styles.css";
import { DataTable, type DataTableProps } from "../src/data/index.js";
import { ConfirmDialog } from "../src/feedback/index.js";
import { Button } from "../src/index.js";
import { render } from "./render.js";

const stations = ["North Jetty", "Salt Marsh", "South Pier", "South Lock", "West Sound", "Old Harbour"].map((name) => ({
  id: name,
  name,
}));
type Station = (typeof stations)[number];
const shared = {
  caption: "Channel survey",
  columns: [{ id: "name", label: "Station", value: (s: Station) => s.name }],
  getId: (s: Station) => s.id,
  rowLabel: (s: Station) => "Select " + s.name,
  pageSize: 3,
};
const button = (name: string) => page.getByRole("button", { name, exact: true });
const all = button("Select all 6 matches");
const clear = button("Clear selection");
const archive = button("Archive selected");
const search = page.getByRole("searchbox");
const spot = (name: string) => {
  const box = button(name).element().getBoundingClientRect();
  return [box.left, box.top].map(Math.round);
};

function Survey({
  onArchive = () => {},
  ...props
}: {
  onArchive?: (ids: readonly string[]) => void;
  rows?: Station[];
}) {
  return (
    <DataTable
      {...shared}
      rows={props.rows ?? stations}
      renderBulk={(ids) => (
        <Button size="xs" onClick={() => onArchive(ids)}>
          Archive selected
        </Button>
      )}
    />
  );
}

for (const direction of ["ltr", "rtl"] as const)
  test(`actions and empty results align with the search field in ${direction}`, async () => {
    await page.viewport(320, 800);
    const { container } = await render(<Survey />, { direction });
    const start = (element: Element) => element.getBoundingClientRect()[direction === "ltr" ? "left" : "right"];
    const edge = start(search.element());
    expect(start(button("Previous").element())).toBeCloseTo(edge, 0);
    expect(start(clear.element())).toBeCloseTo(edge, 0);
    await userEvent.click(all);
    expect(start(clear.element())).toBeCloseTo(edge, 0);
    await userEvent.fill(search, "missing");
    expect(start(container.querySelector(".aq-collection-message")!)).toBeCloseTo(edge, 0);
  });

for (const width of [320, 375, 1280])
  for (const step of ["at rest", "after choosing a page", "from the next page"])
    test(`a double tap on Select all stays on it at ${width}px ${step}`, async () => {
      await page.viewport(width, 800);
      const onArchive = vi.fn();
      const { container } = await render(<Survey onArchive={onArchive} />);
      if (step !== "at rest") await userEvent.click(page.getByRole("checkbox", { name: "Select this page" }));
      if (step === "from the next page") await userEvent.click(button("Next"));
      const before = [spot("Select all 6 matches"), spot("Clear selection")];
      await userEvent.dblClick(all);
      expect(onArchive).not.toHaveBeenCalled();
      const count = container.querySelector<HTMLElement>(".aq-bulk output");
      await expect.element(count).toHaveTextContent("6 selected (3 off this page)");
      await expect.element(all).toHaveAttribute("aria-disabled", "true");
      await expect.element(all).toHaveAttribute("data-disabled");
      expect([spot("Select all 6 matches"), spot("Clear selection")]).toEqual(before);
    });

test("selection buttons keep focus and the page keeps its place", async () => {
  await page.viewport(375, 420);
  await render(<Survey />);
  await userEvent.click(page.getByRole("checkbox", { name: "Select this page" }));
  all.element().focus();
  all.element().scrollIntoView({ block: "center" });
  const top = window.scrollY;
  expect(top).toBeGreaterThan(0);
  await userEvent.keyboard("{Enter}");
  await expect.element(all).toHaveFocus();
  expect(window.scrollY).toBe(top);
  clear.element().focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByRole("checkbox", { name: "Select North Jetty" })).not.toBeChecked();
  await expect.element(clear).toHaveFocus();
  await expect.element(clear).toHaveAttribute("aria-disabled", "true");
  await userEvent.keyboard("{Enter}");
  await expect.element(clear).toHaveFocus();
});

test("the selection count is an existing, empty region before the first selection", async () => {
  const { container } = await render(<Survey />);
  const count = container.querySelector<HTMLElement>(".aq-bulk output");
  expect(count).toBeInstanceOf(HTMLElement);
  expect(count).toBeEmptyDOMElement();
  await userEvent.click(page.getByRole("checkbox", { name: "Select North Jetty" }));
  await expect.element(count).toHaveTextContent("1 selected");
});

type Extra = Partial<Pick<DataTableProps<Station>, "pending" | "matchIds" | "error">>;
function Remote({ renderBulk, ...props }: Extra & { renderBulk: () => ReactNode }) {
  const [selection, select] = useState<readonly string[]>(["North Jetty"]);
  const rows = props.pending || props.error ? [] : stations.slice(0, 3);
  return (
    <DataTable
      {...shared}
      {...props}
      result={{ rows, total: 6 }}
      selection={selection}
      onSelectionChange={select}
      renderBulk={renderBulk}
    />
  );
}
const matchIds = stations.map((s) => s.id);
const waiting: Extra[] = [{ pending: true }, { error: "Connection lost" }];

test("selection buttons stay in place while a remote page loads or fails", async () => {
  await page.viewport(375, 800);
  const onArchive = vi.fn();
  const renderBulk = () => (
    <Button size="xs" onClick={onArchive}>
      Archive selected
    </Button>
  );
  const { container, rerender } = await render(<Remote matchIds={matchIds} renderBulk={renderBulk} />);
  const offset = () => spot("Clear selection")[0]! - container.getBoundingClientRect().left;
  const before = offset();
  for (const state of waiting) {
    await rerender(<Remote matchIds={matchIds} renderBulk={renderBulk} />);
    all.element().focus();
    await rerender(<Remote {...state} renderBulk={renderBulk} />);
    await expect.element(all).toHaveFocus();
    await expect.element(all).toHaveAttribute("aria-disabled", "true");
    expect(offset()).toBe(before);
    await userEvent.keyboard("{Enter}");
    await expect.element(page.getByText("1 selected", { exact: true })).toBeVisible();
  }
  // An action whose rows cannot be checked is unavailable. Its focus moves to the count beside it.
  await rerender(<Remote matchIds={matchIds} renderBulk={renderBulk} />);
  archive.element().focus();
  await rerender(<Remote pending renderBulk={renderBulk} />);
  await expect.element(container.querySelector<HTMLElement>(".aq-bulk output")).toHaveFocus();
  expect(container.querySelector(".aq-bulk-actions")).toHaveAttribute("inert");
  await expect.element(search).not.toHaveFocus();
  await rerender(<Remote matchIds={matchIds} renderBulk={renderBulk} />);
  await userEvent.click(archive);
  expect(onArchive).toHaveBeenCalledOnce();
});

test("reloading the rows does not cancel a confirmation opened from the selection", async () => {
  const signals: AbortSignal[] = [];
  const renderBulk = () => (
    <ConfirmDialog
      renderTrigger={(props) => (
        <Button size="xs" {...props}>
          Archive selected
        </Button>
      )}
      title="Archive one station?"
      confirmLabel="Archive"
      onConfirm={(signal) => {
        signals.push(signal);
        return new Promise(() => {});
      }}
    >
      It becomes read-only.
    </ConfirmDialog>
  );
  const { rerender } = await render(<Remote matchIds={matchIds} renderBulk={renderBulk} />);
  await userEvent.click(archive);
  await userEvent.click(button("Archive"));
  await rerender(<Remote pending renderBulk={renderBulk} />);
  await expect.element(page.getByRole("dialog")).toBeVisible();
  expect(signals.map((signal) => signal.aborted)).toEqual([false]);
});

test("loading the first remote page does not move Clear selection under the pointer", async () => {
  await page.viewport(375, 800);
  const { container, rerender } = await render(<Remote pending renderBulk={() => null} />);
  const place = () => {
    const [left, top] = spot("Clear selection");
    const bar = container.querySelector(".aq-bulk")!.getBoundingClientRect();
    return [left! - bar.left, top! - bar.top].map(Math.round);
  };
  const before = place();
  await rerender(<Remote matchIds={matchIds} renderBulk={() => null} />);
  await expect.element(all).toBeVisible();
  expect(place()).toEqual(before);
});

function Slow({ keep = false, confirm = false, until }: { keep?: boolean; confirm?: boolean; until: Promise<void> }) {
  const [selection, select] = useState<readonly string[]>(["North Jetty"]);
  const [pending, setPending] = useState(false);
  const run = () => {
    setPending(true);
    void until.then(() => {
      if (!keep) select([]);
      setPending(false);
    });
  };
  return (
    <DataTable
      {...shared}
      result={{ rows: pending ? [] : stations.slice(0, 3), total: 6 }}
      matchIds={matchIds}
      pending={pending}
      selection={selection}
      onSelectionChange={select}
      renderBulk={() =>
        confirm ? (
          <ConfirmDialog
            renderTrigger={(props) => <Button {...props}>Archive selected</Button>}
            title="Archive one station?"
            confirmLabel="Archive"
            onConfirm={run}
          >
            It becomes read-only.
          </ConfirmDialog>
        ) : (
          <Button onClick={run}>Archive selected</Button>
        )
      }
    />
  );
}

test("focus leaves the empty count when a slow bulk action clears the selection", async () => {
  const { promise, resolve } = Promise.withResolvers<void>();
  const { container } = await render(<Slow until={promise} />);
  const count = container.querySelector<HTMLElement>(".aq-bulk output");
  archive.element().focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(count).toHaveFocus();
  resolve();
  await expect.element(count).toBeEmptyDOMElement();
  await expect.element(search).toHaveFocus();
});

test("focus returns beside a kept selection after a confirmed action reloads the rows", async () => {
  const { promise, resolve } = Promise.withResolvers<void>();
  const { container } = await render(<Slow keep confirm until={promise} />);
  await userEvent.click(archive);
  await userEvent.click(button("Archive"));
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
  expect(container.querySelector(".aq-bulk-actions")).toHaveAttribute("inert");
  resolve();
  await expect.element(page.getByRole("checkbox", { name: "Select North Jetty" })).toBeChecked();
  await expect.element(container.querySelector<HTMLElement>(".aq-bulk output")).toHaveFocus();
});
