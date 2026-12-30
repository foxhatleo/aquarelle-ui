import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import "../src/data/styles.css";
import { DataTable, initialQuery, queryRows, useLatestQuery, type TableQuery } from "../src/data/index.js";
import { useControllable } from "../src/state/model.js";
import { render } from "./render.js";

const stations = ["North Jetty", "Salt Marsh", "South Pier", "South Lock", "West Sound", "Old Harbour"].map((name) => ({
  id: name,
  name,
  depth: name.length,
}));
type Station = (typeof stations)[number];
const shared = {
  caption: "Channel survey",
  columns: [
    { id: "name", label: "Station", value: (s: Station) => s.name, sortable: true },
    { id: "depth", label: "Depth", value: (s: Station) => s.depth },
  ],
  getId: (s: Station) => s.id,
  rowLabel: (s: Station) => "Select " + s.name,
  pageSize: 3,
};
const button = (name: string) => page.getByRole("button", { name, exact: true });
// WebKit does not focus a button on click.
async function press(name: string) {
  await expect.element(button(name)).toBeVisible();
  button(name).element().focus();
  await userEvent.keyboard("{Enter}");
}
const row = (name: string) => page.getByRole("checkbox", { name: "Select " + name });
const search = page.getByRole("searchbox");
const table = (container: HTMLElement) => container.querySelector("table")!;
const bodyRows = (container: HTMLElement) => Array.from(container.querySelectorAll("tbody tr"));

/** A server that answers when told to, in the order it was asked. */
function server() {
  const waiting: { query: TableQuery; answer: () => void; fail: () => void }[] = [];
  const load = (query: TableQuery) =>
    new Promise<ReturnType<typeof queryRows<Station>>>((resolve, reject) => {
      const answer = () => resolve(queryRows(stations, shared.columns, query, shared.pageSize));
      waiting.push({ query, answer, fail: () => reject(new Error("Disconnected")) });
    });
  const next = async (kind: "answer" | "fail" = "answer") => {
    await vi.waitFor(() => expect(waiting.length).toBeGreaterThan(0));
    // Only the newest request counts. StrictMode asks twice.
    waiting.at(-1)![kind]();
    waiting.length = 0;
  };
  return { load, next };
}
interface RemoteProps {
  load: ReturnType<typeof server>["load"];
  onSelect?: (ids: readonly string[]) => void;
}
function Remote({ load, onSelect = () => {} }: RemoteProps) {
  const [query, update] = useControllable<TableQuery>(undefined, initialQuery);
  const remote = useLatestQuery(JSON.stringify(query), () => load(query));
  const data = remote.status === "ready" ? remote.data : remote.previous;
  return (
    <DataTable
      {...shared}
      query={query}
      onQueryChange={update}
      onSelectionChange={onSelect}
      pending={remote.status === "pending"}
      error={
        remote.status === "failed" && (
          <>
            Connection lost. <button onClick={remote.retry}>Retry</button>
          </>
        )
      }
      matchIds={data?.matches.map(shared.getId) ?? []}
      result={data ?? { rows: [] }}
    />
  );
}

for (const width of [320, 1000])
  test(`the rows and the pager stay in place while the next page loads at ${width}px`, async () => {
    await page.viewport(width, 800);
    const { load, next } = server();
    const { container } = await render(<Remote load={load} />);
    await next();
    await expect.element(row("North Jetty")).toBeVisible();
    const place = () => [
      table(container).getBoundingClientRect().height,
      button("Next").element().getBoundingClientRect().top - container.getBoundingClientRect().top,
    ];
    const before = place();
    await press("Next");
    await expect.element(table(container)).toHaveAttribute("aria-busy", "true");
    expect(place()).toEqual(before);
    await expect.element(row("North Jetty")).toBeVisible();
    await expect.element(page.getByText("Page 2 of 2", { exact: true })).toBeVisible();
    await expect.element(button("Next")).toHaveFocus();
    await next();
    await expect.element(row("South Lock")).toBeVisible();
    await expect.element(row("North Jetty")).not.toBeInTheDocument();
    await expect.element(table(container)).toHaveAttribute("aria-busy", "false");
    expect(place()).toEqual(before);
  });

test("rows that are out of date look muted, keep focus and cannot be selected", async () => {
  const { load, next } = server();
  const onSelect = vi.fn();
  const { container } = await render(<Remote load={load} onSelect={onSelect} />);
  await next();
  await userEvent.click(row("Salt Marsh"));
  expect(onSelect).toHaveBeenLastCalledWith(["Salt Marsh"]);
  onSelect.mockClear();
  const color = (name: string) => getComputedStyle(page.getByText(name, { exact: true }).element()).color;
  const fresh = color("North Jetty");
  await userEvent.click(button("Station"));
  await expect.element(table(container)).toHaveAttribute("aria-busy", "true");
  expect(color("North Jetty")).not.toBe(fresh);
  const whole = page.getByRole("checkbox", { name: "Select this page" });
  for (const box of [row("North Jetty"), row("Salt Marsh"), whole]) {
    const input = box.element() as HTMLInputElement;
    const { checked, indeterminate } = input;
    await expect.element(box).toHaveAttribute("aria-disabled", "true");
    expect(input.disabled).toBe(false);
    await userEvent.click(box, { force: true });
    input.focus();
    await userEvent.keyboard(" ");
    expect([input.checked, input.indeterminate]).toEqual([checked, indeterminate]);
    expect(document.activeElement).toBe(input);
  }
  expect(onSelect).not.toHaveBeenCalled();
  await next();
  await expect.element(table(container)).toHaveAttribute("aria-busy", "false");
  await expect.element(whole).toHaveFocus();
  await expect.element(whole).toHaveAttribute("aria-disabled", "false");
});

test("a first load reserves the height of its rows", async () => {
  await page.viewport(1000, 800);
  const { load, next } = server();
  const { container } = await render(<Remote load={load} />);
  const reserved = bodyRows(container);
  expect(reserved).toHaveLength(3);
  for (const item of reserved) {
    expect(item.getAttribute("aria-hidden")).toBe("true");
    expect(item.children).toHaveLength(3);
  }
  const before = table(container).getBoundingClientRect().height;
  await next();
  await expect.element(row("North Jetty")).toBeVisible();
  expect(Math.abs(table(container).getBoundingClientRect().height - before)).toBeLessThan(2);
});

test("an empty result keeps its message while the next search loads", async () => {
  await page.viewport(375, 800);
  const { load, next } = server();
  const { container } = await render(<Remote load={load} />);
  await next();
  await expect.element(row("North Jetty")).toBeVisible();
  await search.fill("zz");
  await next();
  const message = page.getByText('No rows match "zz"', { exact: true });
  await expect.element(message).toBeVisible();
  const height = () => container.querySelector(".aq-collection")!.getBoundingClientRect().height;
  const before = height();
  await search.fill("zzz");
  await expect.element(table(container)).toHaveAttribute("aria-busy", "true");
  await expect.element(message).toBeVisible();
  await expect.element(button("Clear search")).toBeVisible();
  expect(container.querySelector("tbody [aria-hidden]")).toBeNull();
  expect(height()).toBe(before);
  await next();
  await expect.element(table(container)).toHaveAttribute("aria-busy", "false");
  expect(height()).toBe(before);
});

test("a failed query keeps the headers and the pager and says so below them", async () => {
  const { load, next } = server();
  const { container } = await render(<Remote load={load} />);
  await next();
  await press("Next");
  await next("fail");
  const alert = page.getByRole("alert");
  await expect.element(alert).toHaveTextContent("Connection lost. Retry");
  await expect.element(page.getByRole("columnheader", { name: "Depth" })).toBeVisible();
  await expect.element(button("Next")).toHaveFocus();
  expect(bodyRows(container)).toHaveLength(0);
  expect(table(container).getBoundingClientRect().bottom).toBeLessThanOrEqual(
    alert.element().getBoundingClientRect().top,
  );
  // The rows from before the failure return while the retry runs.
  await userEvent.click(button("Retry"));
  await expect.element(row("North Jetty")).toBeVisible();
  await next();
  await expect.element(row("South Lock")).toBeVisible();
});

test("local rows stay on screen while they refresh, and none yet means a first load", async () => {
  const { container, rerender } = await render(<DataTable {...shared} rows={stations} pending />);
  await expect.element(row("North Jetty")).toBeVisible();
  await search.fill("zz");
  await expect.element(page.getByText('No rows match "zz"')).toBeVisible();
  expect(container.querySelector("tbody [aria-hidden]")).toBeNull();
  await rerender(<DataTable {...shared} rows={[]} pending />);
  expect(bodyRows(container)).toHaveLength(3);
});
