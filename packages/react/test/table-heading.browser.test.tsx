import { expect, onTestFinished, test } from "vitest";
import { page } from "vitest/browser";

import "../src/data/styles.css";
import { DataTable, type TableLabels } from "../src/data/index.js";
import { render } from "./render.js";

const stations = ["North Jetty", "Salt Marsh", "South Pier", "West Sound"].map((name) => ({ id: name, name }));
type Station = (typeof stations)[number];
const shared = {
  caption: "Channel survey",
  rows: stations,
  columns: [{ id: "name", label: "Station", value: (s: Station) => s.name }],
  getId: (s: Station) => s.id,
};
const search = page.getByRole("searchbox");
const box = (element: Element) => element.getBoundingClientRect();
const table = () => page.getByRole("table").element();
const german: TableLabels = { count: (n) => n + " übereinstimmende Messstationsaufzeichnungen gefunden" };

for (const width of [320, 375, 1280])
  test(`a new count moves neither the table nor the search field at ${width}px`, async () => {
    await page.viewport(width, 800);
    const labels = { loading: "Loading the survey…" };
    const { rerender } = await render(<DataTable {...shared} labels={labels} />);
    const place = () => [box(table()).top, box(search.element()).width];
    const before = place();
    await rerender(<DataTable {...shared} labels={labels} pending />);
    await expect.element(page.getByText(labels.loading)).toBeVisible();
    expect(place()).toEqual(before);
    await rerender(<DataTable {...shared} labels={labels} />);
    await search.fill("zzz");
    await expect.element(page.getByText("West Sound")).not.toBeInTheDocument();
    expect(place()).toEqual(before);
    expect(before[1]).toBeLessThanOrEqual(384);
  });

test("a longer count does not wrap a title that just fits", async () => {
  await page.viewport(1000, 800);
  const caption = "Water depth in the northern channel";
  const labels = { count: () => "1,200 results" };
  const show = (width: number, pending: boolean) => (
    <div style={{ width }}>
      <DataTable {...shared} caption={caption} labels={labels} pending={pending} />
    </div>
  );
  const { container, rerender } = await render(show(900, true));
  const textWidth = (selector: string) => {
    const range = document.createRange();
    range.selectNodeContents(container.querySelector(selector)!);
    return range.getBoundingClientRect().width;
  };
  const count = ".aq-collection-head > output";
  const title = textWidth(".aq-table-caption");
  const short = textWidth(count);
  await rerender(show(900, false));
  const long = textWidth(count);
  expect(long).toBeGreaterThan(short + 8);
  // Room for the title beside the short count, but not beside the long one.
  const gap = parseFloat(getComputedStyle(container.querySelector(".aq-collection-head")!).columnGap);
  const width = title + gap + (short + long) / 2;
  await rerender(show(width, true));
  const top = box(table()).top;
  await rerender(show(width, false));
  expect(box(table()).top).toBe(top);
});

for (const direction of ["ltr", "rtl"] as const) {
  test(`a long title stays in view while its columns scroll in ${direction}`, async () => {
    await page.viewport(375, 800);
    const caption = "Water depth and salinity at every station in the northern channel, spring survey";
    const columns = ["Station", "Record", "Water", "Visit", "Depth"].map((label) => ({
      id: label,
      label,
      value: (s: Station) => s.name,
    }));
    const { container } = await render(<DataTable {...shared} caption={caption} columns={columns} />, { direction });
    const region = container.querySelector(".aq-scroll-region")!;
    expect(region.scrollWidth).toBeGreaterThan(region.clientWidth);
    const title = page.getByText(caption, { exact: true }).element();
    expect(box(title).left).toBeGreaterThanOrEqual(0);
    expect(box(title).right).toBeLessThanOrEqual(375);
    expect(title.scrollWidth).toBeLessThanOrEqual(title.clientWidth);
    await expect.element(page.getByRole("table", { name: caption, exact: true })).toBeVisible();
  });

  for (const zoom of ["100%", "200%"])
    test(`a long count wraps without squeezing the title at ${zoom} text in ${direction}`, async () => {
      await page.viewport(320, 800);
      document.documentElement.style.fontSize = zoom;
      onTestFinished(() => void document.documentElement.style.removeProperty("font-size"));
      const { container } = await render(<DataTable {...shared} labels={german} />, { direction });
      const count = page.getByText(german.count!(4), { exact: true });
      await expect.element(count).toBeVisible();
      const title = box(page.getByText(shared.caption, { exact: true }).element());
      expect(title.width).toBeGreaterThan(box(container).width * 0.9);
      expect(box(count.element()).left).toBeGreaterThanOrEqual(0);
      expect(box(count.element()).right).toBeLessThan(320.5);
      expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
    });
}

test("the pager says which page this is", async () => {
  await render(<DataTable {...shared} pageSize={3} />, { direction: "rtl" });
  const position = page.getByText("Page 1 of 2", { exact: true });
  await expect.element(position).toBeVisible();
  await expect.element(position).toHaveStyle({ direction: "ltr" });
});
