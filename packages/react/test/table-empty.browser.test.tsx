import { expect, test, vi } from "vitest";
import { commands, page, userEvent } from "vitest/browser";

import "../src/data/styles.css";
import { DataTable } from "../src/data/index.js";
import { EmptyState } from "../src/index.js";
import { render } from "./render.js";

const stations = ["North Jetty", "Salt Marsh"].map((name) => ({ id: name, name }));
type Station = (typeof stations)[number];
const shared = {
  caption: "Channel survey",
  columns: [
    { id: "name", label: "Station", value: (s: Station) => s.name, sortable: true },
    { id: "id", label: "Record", value: (s: Station) => s.id },
  ],
  getId: (s: Station) => s.id,
};
const search = page.getByRole("searchbox");
const nothing = page.getByText("There are no records to show.", { exact: true });
const count = page.getByText("0 results", { exact: true });

test("an empty collection does not blame a search", async () => {
  await render(<DataTable {...shared} rows={[]} rowLabel={(s) => s.name} />);
  await expect.element(nothing).toBeVisible();
  await expect.element(count).toBeVisible();
  await expect.element(page.getByText(/match/)).not.toBeInTheDocument();
  await expect.element(page.getByRole("button", { name: "Clear search" })).not.toBeInTheDocument();
  // There is nothing to sort, but the columns keep their names.
  await expect.element(page.getByRole("columnheader", { name: "Station" })).toBeVisible();
  await expect.element(page.getByRole("button", { name: "Station" })).not.toBeInTheDocument();
  await expect.element(page.getByRole("checkbox")).toHaveAttribute("aria-disabled", "true");
  expect(await commands.audit()).toEqual([]);
});

test("a search without results names its term and can be cleared", async () => {
  await render(<DataTable {...shared} rows={stations} emptyState="Add the first station." />);
  await search.fill(" zz ");
  await expect.element(page.getByText('No rows match "zz"', { exact: true })).toBeVisible();
  await expect.element(count).toBeVisible();
  await expect.element(page.getByText("Add the first station.")).not.toBeInTheDocument();
  await expect.element(page.getByRole("button", { name: "Station" })).toBeVisible();
  page.getByRole("button", { name: "Clear search" }).element().focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(search).toHaveFocus();
  await expect.element(search).toHaveValue("");
  await expect.element(page.getByRole("rowheader", { name: "Salt Marsh" })).toBeVisible();
});

for (const direction of ["ltr", "rtl"] as const)
  test(`the message stays in view beside columns that scroll in ${direction}`, async () => {
    await page.viewport(320, 800);
    const columns = ["Station", "Record", "Water", "Visit", "Depth"].map((label) => ({
      id: label,
      label,
      value: (s: Station) => s.name,
    }));
    const { container } = await render(
      <DataTable
        {...shared}
        columns={columns}
        rows={[]}
        emptyState={
          <EmptyState title="No stations yet" order={2} action={<button>Add a station</button>}>
            Add the first station to begin the survey.
          </EmptyState>
        }
      />,
      { direction },
    );
    const region = container.querySelector(".aq-scroll-region")!;
    expect(region.scrollWidth).toBeGreaterThan(region.clientWidth);
    await expect.element(nothing).not.toBeInTheDocument();
    const box = page.getByRole("region", { name: "No stations yet" }).element().getBoundingClientRect();
    expect(box.left).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(320);
    await expect.element(page.getByRole("button", { name: "Add a station" })).toBeVisible();
  });

test("the message names the search that was answered, not the one still loading", async () => {
  const query = (term: string) => ({ search: term, page: 1, sort: null });
  const none = { rows: [], total: 0 };
  const { container, rerender } = await render(<DataTable {...shared} query={query("zz")} result={none} />);
  const message = () => container.querySelector(".aq-collection-message")?.textContent;
  expect(message()).toContain('"zz"');
  await rerender(<DataTable {...shared} query={query("salt")} result={none} pending />);
  expect(message()).toContain('"zz"');
  await rerender(<DataTable {...shared} query={query("salt")} result={{ rows: stations.slice(1), total: 1 }} />);
  expect(message()).toBeUndefined();
  await rerender(<DataTable {...shared} query={query("salt")} result={none} error="Connection lost" />);
  expect(message()).toBeUndefined();
});

test("a page past the end does not claim that there are no records", async () => {
  const onQueryChange = vi.fn();
  const query = { search: "", page: 3, sort: null };
  const { container } = await render(
    <DataTable {...shared} pageSize={1} query={query} onQueryChange={onQueryChange} result={{ rows: [], total: 2 }} />,
  );
  await expect.element(page.getByText("2 results", { exact: true })).toBeVisible();
  expect(container.querySelector(".aq-collection-message")).toBeNull();
  await expect.element(page.getByRole("button", { name: "Station" })).toBeVisible();
  await expect.element(page.getByRole("button", { name: "Next" })).toHaveAttribute("aria-disabled", "true");
  await expect.element(page.getByText("Page 3 of 2", { exact: true })).toBeVisible();
  await userEvent.click(page.getByRole("button", { name: "Previous" }));
  expect(onQueryChange.mock.calls).toEqual([[{ ...query, page: 2 }]]);
});
