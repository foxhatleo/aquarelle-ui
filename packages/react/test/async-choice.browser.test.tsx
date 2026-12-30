import "../src/styles/styles.css";
import "../src/forms/styles.css";
import { expect, test, vi } from "vitest";
import { commands, page, userEvent } from "vitest/browser";

import { AsyncChoice, type Choice } from "../src/forms/index.js";
import { TextInput } from "../src/index.js";
import { render } from "./render.js";

const names = ["Alder", "Birch", "Cedar", "North Jetty", "North Mole", "South Pier"];
const choices = (list: readonly string[]) => list.map((label): Choice => ({ value: label.toLowerCase(), label }));
const matching = (term: string) =>
  choices(names.filter((name) => name.toLowerCase().includes(term.trim().toLowerCase())));
const search = () => page.getByRole("searchbox", { name: "Search" });
const radios = () => page.getByRole("radio").elements();
const status = () => page.getByRole("status");
const shown = (count: number) => expect.poll(() => radios().length).toBe(count);
const field = () => document.querySelector(".aq-options")!;
const box = (element: Element) => element.getBoundingClientRect();

/** Requests that wait until the test answers them. */
function requests() {
  const waiting: { term: string; answer: (choices: Choice[]) => void; fail: (error: unknown) => void }[] = [];
  const load = (term: string) =>
    new Promise<Choice[]>((answer, fail) => {
      waiting.push({ term, answer, fail });
    });
  const answer = () => {
    const { term, answer: settle } = waiting.at(-1)!;
    settle(matching(term));
  };
  return { waiting, load, answer };
}

test("a search asks once typing pauses, keeps its choices meanwhile and announces how many are ready", async () => {
  const { waiting, load, answer } = requests();
  await render(<AsyncChoice label="Station" load={load} debounce={500} />);
  await expect.element(status()).toHaveTextContent("Loading…");
  // StrictMode starts the first request twice.
  answer();
  await expect.element(status()).toHaveTextContent("6 choices");
  const first = waiting.length;
  const height = box(field()).height;
  const counts = new Set<number>();
  const observer = new MutationObserver(() => counts.add(radios().length));
  observer.observe(field(), { subtree: true, childList: true, characterData: true });

  await userEvent.type(search(), "north");
  await expect.element(status()).toHaveTextContent("Loading…");
  await expect.element(page.getByRole("radiogroup", { name: "Station" })).toHaveAttribute("aria-busy", "true");
  expect(radios()).toHaveLength(6);
  expect(Math.abs(box(field()).height - height)).toBeLessThanOrEqual(2);
  await expect.poll(() => waiting.length).toBe(first + 1);
  expect(waiting.at(-1)!.term).toBe("north");
  expect(radios()).toHaveLength(6);

  answer();
  await expect.element(status()).toHaveTextContent("2 choices");
  await expect.element(page.getByRole("radiogroup")).toHaveAttribute("aria-busy", "false");
  observer.disconnect();
  expect(Array.from(counts).toSorted()).toEqual([2, 6]);
});

test("without a pause every change asks at once", async () => {
  const load = vi.fn(async (term: string) => matching(term));
  await render(<AsyncChoice label="Station" load={load} debounce={0} />);
  await shown(6);
  await userEvent.type(search(), "sou");
  await shown(1);
  await expect.element(status()).toHaveTextContent("1 choice");
  expect(load.mock.calls.map(([term]) => term)).toEqual(expect.arrayContaining(["s", "so", "sou"]));
});

test("another source never shows the choices of the one before", async () => {
  const { load, answer } = requests();
  const show = (sourceKey: string) => <AsyncChoice label="Station" sourceKey={sourceKey} load={load} />;
  const { rerender } = await render(show("coast"));
  answer();
  await shown(6);
  await rerender(show("river"));
  expect(radios()).toHaveLength(0);
  await expect.element(status()).toHaveTextContent("Loading…");
});

test("a selection without a known name is not called unavailable while its name can still arrive", async () => {
  const { load, answer } = requests();
  await render(<AsyncChoice label="Station" defaultValue="birch" load={load} />);
  await expect.element(status()).toHaveTextContent("Loading…");
  expect(field()).not.toMatchTextContent(/Selection name unavailable/);
  answer();
  await expect.element(page.getByRole("radio", { name: "Birch" })).toBeChecked();
});

test("a failed search hides the old choices, and a retry does not bring them back", async () => {
  const { waiting, load, answer } = requests();
  await render(<AsyncChoice label="Station" load={load} debounce={0} />);
  answer();
  await shown(6);
  await userEvent.fill(search(), "north");
  await expect.poll(() => waiting.at(-1)!.term).toBe("north");
  waiting.at(-1)!.fail("offline");
  await expect.element(status()).toHaveTextContent("Could not load choices.");
  expect(radios()).toHaveLength(0);
  const retry = page.getByRole("button", { name: "Retry" });
  expect(box(retry.element()).width).toBeLessThan(120);
  const asked = waiting.length;
  await userEvent.click(retry);
  await expect.element(search()).toHaveFocus();
  await expect.element(status()).toHaveTextContent("Loading…");
  expect(radios()).toHaveLength(0);
  await expect.poll(() => waiting.length).toBeGreaterThan(asked);
  answer();
  await expect.element(status()).toHaveTextContent("2 choices");
});

for (const outcome of ["leaves it out", "fails"]) {
  test(`focus on an old choice moves to the search field when the search ${outcome}`, async () => {
    const { waiting, load, answer } = requests();
    await render(<AsyncChoice label="Station" load={load} debounce={0} />);
    answer();
    await shown(6);
    await userEvent.fill(search(), "north");
    await expect.poll(() => waiting.at(-1)!.term).toBe("north");
    const old = page.getByRole("radio", { name: "Alder" });
    (old.element() as HTMLElement).focus();
    await expect.element(old).toHaveFocus();
    if (outcome === "fails") waiting.at(-1)!.fail("offline");
    else answer();
    await expect.element(old).not.toBeInTheDocument();
    await expect.element(search()).toHaveFocus();
  });
}

test("focus stays on an old choice that the new results keep", async () => {
  const { waiting, load, answer } = requests();
  await render(<AsyncChoice label="Station" load={load} debounce={0} />);
  answer();
  await shown(6);
  await userEvent.fill(search(), "north");
  await expect.poll(() => waiting.at(-1)!.term).toBe("north");
  const kept = page.getByRole("radio", { name: "North Mole" });
  (kept.element() as HTMLElement).focus();
  answer();
  await shown(2);
  await expect.element(kept).toHaveFocus();
});

test("an error belongs to the choices, reads like other field errors and moves nothing above it", async () => {
  const show = (error?: string) => (
    <>
      <AsyncChoice label="Station" load={async () => matching("")} {...(error && { error })} />
      <TextInput label="Name" error="Enter a name." />
    </>
  );
  const { rerender } = await render(show());
  await shown(6);
  const places = () => [search().element(), status().element(), ...radios()].map((element) => box(element).top);
  const before = places();
  await rerender(show("Select a station"));
  expect(places()).toEqual(before);

  const group = page.getByRole("radiogroup", { name: "Station" });
  await expect.element(group).toHaveAttribute("aria-invalid", "true");
  await expect.element(group).toHaveAccessibleDescription("Select a station");
  await expect.element(search()).toHaveAccessibleDescription("Select a station");
  await expect.element(search()).not.toHaveAttribute("aria-invalid", "true");
  // ARIA has no invalid state for a plain group.
  expect(field()).not.toHaveAttribute("aria-invalid");
  for (const radio of radios()) expect(radio).toHaveAttribute("data-error", "true");

  const [message, reference] = ["Select a station", "Enter a name."].map((text) => page.getByText(text).element());
  const style = (element: Element) => {
    const { fontSize, lineHeight, color } = getComputedStyle(element);
    return { fontSize, lineHeight, color };
  };
  expect(style(message!)).toEqual(style(reference!));
  expect(style(message!).fontSize).toBe("14px");
  expect(box(message!).top - box(message!.previousElementSibling!).bottom).toBeCloseTo(8, 0);
  expect(await commands.audit()).toEqual([]);
});

test("the choices form one column, and the status uses the small text size", async () => {
  await page.viewport(1000, 800);
  await render(<AsyncChoice label="Station" load={async () => matching("")} />);
  await shown(6);
  expect(new Set(radios().map((radio) => box(radio).left)).size).toBe(1);
  expect(getComputedStyle(status().element()).fontSize).toBe("14px");
});

test("the provider and the field translate every string, and counts follow the locale", async () => {
  const many = Array.from({ length: 1234 }, (_, i) => `Station ${i}`);
  const show = (load: (term: string) => Promise<Choice[]>) => (
    <AsyncChoice label="Messstelle" labels={{ search: "Messstelle suchen" }} load={load} debounce={0} />
  );
  const { rerender } = await render(
    show(async () => choices(many)),
    { locale: "de", labels: { asyncChoice: { search: "Suchen", noMatches: "Keine Treffer" } } },
  );
  await expect.element(status()).toMatchTextContent(/1\.234/);
  await expect.element(page.getByRole("searchbox", { name: "Messstelle suchen" })).toBeVisible();
  await rerender(show(async () => []));
  await userEvent.type(page.getByRole("searchbox"), "x");
  await expect.element(status()).toHaveTextContent("Keine Treffer");
});
