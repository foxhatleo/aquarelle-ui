import "../src/styles/styles.css";
import "../src/forms/styles.css";
import { expect, test, vi } from "vitest";
import { commands, page, userEvent } from "vitest/browser";

import { AsyncChoice, type AsyncChoiceProps, type Choice } from "../src/forms/index.js";
import { render } from "./render.js";

const stations = Array.from({ length: 300 }, (_, i): Choice => ({ value: "s" + (i + 1), label: `Station ${i + 1}` }));
const matching = async (term: string) => stations.filter(({ label }) => label.toLowerCase().includes(term));
const search = () => page.getByRole("searchbox", { name: "Search" });
const status = () => page.getByRole("status");
const radio = (name: string) => page.getByRole("radio", { name, exact: true });
const radios = () => page.getByRole("radio").elements();
const shown = (count: number) => expect.poll(() => radios().length).toBe(count);
const button = (name: string) => page.getByRole("button", { name });
const field = () => document.querySelector(".aq-options")!;
const submitted = () => new FormData(document.querySelector("form")!).getAll("station");
const show = (props: Partial<AsyncChoiceProps> = {}) => (
  // Two controls that touch would leave a small mark without the free space that makes it easy to hit.
  <form style={{ display: "grid", gap: 16 }}>
    <AsyncChoice label="Station" name="station" load={matching} debounce={0} {...(props as object)} />
    <button type="submit">Save</button>
  </form>
);

test("a long list shows its first choices and says how many there are", async () => {
  await page.viewport(1000, 800);
  await render(show());
  await shown(8);
  await expect.element(status()).toHaveTextContent("Showing 8 of 300. Keep typing to narrow the list.");
  expect(field().getBoundingClientRect().height).toBeLessThan(700);
  await userEvent.fill(search(), "station 29");
  await expect.element(status()).toHaveTextContent("Showing 8 of 11. Keep typing to narrow the list.");
  await userEvent.fill(search(), "station 299");
  await expect.element(status()).toHaveTextContent("1 choice");
  await expect.element(button("Show more")).not.toBeInTheDocument();
  expect(await commands.audit()).toEqual([]);
});

test("Show more reaches every choice, also when the loader ignores the search", async () => {
  await render(show({ load: async () => stations.slice(0, 20) }));
  await shown(8);
  for (const [count, first] of [
    [16, "Station 9"],
    [20, "Station 17"],
  ] as const) {
    (button("Show more").element() as HTMLElement).focus();
    await userEvent.keyboard("{Enter}");
    await shown(count);
    // The button can disappear, so continue at the first new choice.
    await expect.element(radio(first)).toHaveFocus();
    await expect.element(radio(first)).not.toBeChecked();
  }
  await expect.element(status()).toHaveTextContent("20 choices");
  await expect.element(button("Show more")).not.toBeInTheDocument();
  // Another search starts with a short list again.
  await userEvent.fill(search(), "x");
  await shown(8);
});

test("focus on Show more moves to the search field when the new results need no such button", async () => {
  let answer: (choices: Choice[]) => void = () => {};
  const load = (term: string) =>
    term ? new Promise<Choice[]>((resolve) => (answer = resolve)) : Promise.resolve(stations.slice(0, 20));
  await render(show({ load }));
  await shown(8);
  await userEvent.fill(search(), "station 1");
  await expect.element(status()).toHaveTextContent("Loading…");
  (button("Show more").element() as HTMLElement).focus();
  await expect.element(button("Show more")).toHaveFocus();
  answer(stations.slice(0, 2));
  await shown(2);
  await expect.element(button("Show more")).not.toBeInTheDocument();
  await expect.element(search()).toHaveFocus();
});

test("Show more moves focus straight to the first new choice, also with the last ones", async () => {
  await render(show({ load: async () => stations.slice(0, 12) }));
  await shown(8);
  (button("Show more").element() as HTMLElement).focus();
  const visited: EventTarget[] = [];
  field().addEventListener("focusin", ({ target }) => visited.push(target!));
  await userEvent.keyboard("{Enter}");
  await shown(12);
  await expect.element(radio("Station 9")).toHaveFocus();
  expect(visited).toEqual([radio("Station 9").element()]);
});

test("the application sets the limit", async () => {
  const { rerender } = await render(show({ limit: 3 }));
  await shown(3);
  await rerender(show({ limit: Number.POSITIVE_INFINITY }));
  await shown(300);
  await rerender(show({ limit: 0 }));
  await shown(1);
});

test("a selection past the limit keeps its name and its submitted value", async () => {
  await render(show());
  await shown(8);
  await userEvent.fill(search(), "station 299");
  await userEvent.click(radio("Station 299"));
  expect(submitted()).toEqual(["s299"]);
  await userEvent.fill(search(), "");
  await shown(8);
  await expect.element(page.getByText("Selected Station 299")).toBeVisible();
  expect(submitted()).toEqual(["s299"]);
});

for (const width of [1000, 320]) {
  test(`choosing moves nothing at ${width}px, and the choice can be cleared again`, async () => {
    await page.viewport(width, 800);
    const onChange = vi.fn();
    await render(show({ onChange }));
    await shown(8);
    await expect.element(button("Clear selection")).not.toBeInTheDocument();
    const places = () =>
      [...radios(), document.querySelector("form > button")!].map((e) => e.getBoundingClientRect().top);
    const before = places();
    await userEvent.click(radio("Station 3"));
    await expect.element(button("Clear selection")).toBeVisible();
    expect(places()).toEqual(before);
    expect(submitted()).toEqual(["s3"]);

    await userEvent.click(button("Clear selection"));
    await expect.element(search()).toHaveFocus();
    await expect.element(radio("Station 3")).not.toBeChecked();
    expect(onChange.mock.calls).toEqual([["s3"], [null]]);
    expect(submitted()).toEqual([]);
    expect(places()).toEqual(before);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width);
  });
}

test("an owner can refuse to clear the choice", async () => {
  const onChange = vi.fn();
  await render(show({ value: "s2", onChange }));
  await shown(8);
  await userEvent.click(button("Clear selection"));
  expect(onChange.mock.calls).toEqual([[null]]);
  await expect.element(radio("Station 2")).toBeChecked();
});
