import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { AsyncChoice, type AsyncChoiceProps, type Choice } from "../src/forms/index.js";
import { render, serve } from "./render.js";

const names = ["Alder", "Birch", "Cedar"];
const choices = (list: readonly string[]) => list.map((label): Choice => ({ value: label.toLowerCase(), label }));
const search = () => page.getByRole("searchbox", { name: "Search" });
const radios = (scope: ParentNode = document) =>
  Array.from(scope.querySelectorAll<HTMLInputElement>("input[type=radio]"), (radio) => radio.value);
const request = () =>
  vi.fn<AsyncChoiceProps["load"]>(async (term) =>
    choices(names.filter((name) => name.toLowerCase().includes(term.toLowerCase()))),
  );
/** Longer than the pause before a request. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 60));

test("choices from the server are in its markup, survive hydration and are not requested again", async () => {
  const load = request();
  const { container, hydrate } = await serve(
    <AsyncChoice
      label="Station"
      name="station"
      load={load}
      debounce={20}
      defaultValue="birch"
      defaultChoices={choices(names)}
    />,
  );
  expect(radios(container)).toEqual(["alder", "birch", "cedar"]);
  expect(container.querySelector("output")).toHaveTextContent("3 choices");
  expect(container.querySelector<HTMLInputElement>("input[value=birch]")!.checked).toBe(true);
  const problems = await hydrate();
  await settle();
  expect(radios(container)).toEqual(["alder", "birch", "cedar"]);
  expect(load).not.toHaveBeenCalled();
  expect(problems()).toEqual([]);

  await userEvent.fill(search(), "ced");
  await expect.poll(() => radios(container)).toEqual(["cedar"]);
  expect(load.mock.calls.map(([term]) => term)).toEqual(["ced"]);
  // The name of the hidden choice came with the server's list.
  expect(container).toMatchTextContent(/Selected Birch/);
  // An earlier term is asked again, because the server's answer may be out of date by now.
  await userEvent.clear(search());
  await expect.poll(() => radios(container)).toEqual(["alder", "birch", "cedar"]);
  expect(load.mock.calls.map(([term]) => term)).toEqual(["ced", ""]);
});

for (const props of [{ defaultQuery: "ced" }, { query: "ced", onQueryChange: () => {} }])
  test(`the server's choices answer the ${props.query ? "controlled" : "default"} search`, async () => {
    const load = request();
    await render(
      <AsyncChoice label="Station" load={load} debounce={20} {...props} defaultChoices={choices(["Cedar"])} />,
    );
    await settle();
    expect(radios()).toEqual(["cedar"]);
    expect(load).not.toHaveBeenCalled();
  });

test("an empty answer from the server is an answer", async () => {
  const load = request();
  const { container } = await render(
    <AsyncChoice label="Station" load={load} debounce={20} defaultQuery="xyz" defaultChoices={[]} />,
  );
  await settle();
  expect(container.querySelector("output")).toHaveTextContent("No matches");
  expect(load).not.toHaveBeenCalled();
});

test("text typed before hydration is searched instead of the server's term", async () => {
  const load = request();
  const { container, hydrate } = await serve(
    <AsyncChoice label="Station" load={load} debounce={20} defaultChoices={choices(names)} />,
  );
  await userEvent.type(search(), "bir");
  const problems = await hydrate();
  await expect.poll(() => radios(container)).toEqual(["birch"]);
  expect(load.mock.calls.map(([term]) => term)).toEqual(["bir"]);
  expect(problems()).toEqual([]);
});

test("another source is asked, and new default choices do not replace the list", async () => {
  const load = request();
  const show = (sourceKey: string, list: readonly string[]) => (
    <AsyncChoice label="Station" load={load} debounce={20} sourceKey={sourceKey} defaultChoices={choices(list)} />
  );
  const { rerender } = await render(show("coast", ["Alder"]));
  await rerender(show("coast", ["Birch"]));
  await settle();
  expect(radios()).toEqual(["alder"]);
  expect(load).not.toHaveBeenCalled();
  await rerender(show("river", ["Alder"]));
  await expect.poll(() => radios()).toEqual(["alder", "birch", "cedar"]);
  expect(load).toHaveBeenCalled();
});
