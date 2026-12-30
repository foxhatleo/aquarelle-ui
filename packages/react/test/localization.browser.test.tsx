import { expect, test, vi } from "vitest";
import { page } from "vitest/browser";

import { CodeBlock, CodeTabs } from "../src/code/index.js";
import { DataTable, type TableLabels } from "../src/data/index.js";
import { circledLabels } from "./circled.js";
import { originals } from "./originals.js";
import { render } from "./render.js";
import { screens } from "./screens.js";

const names = ["Öresund", "Zuiderzee", "Alster", "Ängelholm"].map((name) => ({ name }));
const table = (labels?: TableLabels) => (
  <DataTable
    caption="Stations"
    columns={[{ id: "name", label: "Station", value: (row) => row.name, sortable: true }]}
    rows={names}
    getId={(row) => row.name}
    rowLabel={(row) => "Select " + row.name}
    pageSize={3}
    defaultQuery={{ search: "", page: 1, sort: { id: "name", direction: "ascending" } }}
    defaultSelection={["Alster"]}
    {...(labels && { labels })}
  />
);
const german = {
  dataTable: {
    search: "Zeilen filtern",
    clear: "Auswahl aufheben",
    next: "Weiter",
    all: (n: number) => `Alle ${n} Treffer auswählen`,
    selected: (n: number) => `${n} ausgewählt`,
  },
  codeBlock: { wrap: "Zeilen umbrechen", copy: "Code kopieren", region: "Codebeispiel" },
};
const words = (container: HTMLElement) => container.textContent!;

/** Everything on the page that a person reads or hears, in one text for each element. */
function wording() {
  const found: string[] = [];
  const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = texts.nextNode(); node; node = texts.nextNode())
    // A key has the same name in every language.
    if (!node.parentElement!.closest("style, script, kbd")) found.push(node.textContent!);
  const spoken = "aria-label aria-description aria-roledescription aria-valuetext alt placeholder title".split(" ");
  // Mantine measures the text of a field in a hidden copy with a name of its own.
  for (const element of document.body.querySelectorAll(":not([aria-hidden=true])"))
    for (const name of spoken) found.push(element.getAttribute(name) ?? "");
  for (const field of document.querySelectorAll("input"))
    if (field.validity.customError) found.push(field.validationMessage);
  return found;
}
// The names of days, months and the parts of a date come from the locale of the provider.
const english = (options: Intl.DateTimeFormatOptions, dates: Date[]) =>
  dates.map((date) => new Intl.DateTimeFormat("en", options).format(date));
const year = Array.from({ length: 12 }, (_, month) => new Date(2027, month));
const week = Array.from({ length: 7 }, (_, day) => new Date(2027, 0, 1 + day));
const localeWords = [
  "day|month|year|dd|mm|yyyy",
  ...english({ month: "long" }, year),
  ...english({ weekday: "long" }, week),
  ...english({ weekday: "narrow" }, week),
];
const withoutLocale = (text: string) => text.replaceAll(new RegExp(`\\b(${localeWords.join("|")})\\b`, "g"), "");
test("every component of this package is checked for words of its own", () => {
  expect(originals.filter((name) => !screens[name]?.length)).toEqual([]);
});
// The labels and the words of the application have no letters here, so a letter is a word that nobody can translate.
test.each(Object.entries(screens))("%s takes every word from the provider or the application", async (_, states) => {
  await page.viewport(1000, 800);
  for (const { show, expected, press } of states) {
    const { unmount } = await render(show, { labels: circledLabels });
    if (press) {
      const button = page.getByRole("button", { name: press, exact: true }).element() as HTMLElement;
      // Some of these states follow the focus, which a click does not move in Safari. A dialog that has just opened moves
      // it too, so leave no time in between.
      button.focus();
      button.click();
    }
    await vi.waitFor(() => {
      const shown = wording().join("");
      expect(expected.filter((label) => !shown.includes(label))).toEqual([]);
    });
    expect(wording().filter((text) => /\p{L}/u.test(withoutLocale(text)))).toEqual([]);
    await unmount();
  }
});

test("provider labels reach every table and a table can replace some of them", async () => {
  const { container, rerender } = await render(table(), { labels: german });
  await expect.element(page.getByLabelText("Zeilen filtern")).toBeVisible();
  for (const label of ["Auswahl aufheben", "Alle 4 Treffer auswählen", "1 ausgewählt", "Weiter"])
    expect(words(container)).toContain(label);
  // Strings the provider leaves out stay in English.
  expect(words(container)).toContain("Previous");
  await rerender(table({ next: "Nächste Seite", clear: undefined as never }));
  expect(words(container)).toContain("Nächste Seite");
  expect(words(container)).not.toContain("Weiter");
  expect(words(container)).toContain("Auswahl aufheben");
});

test("provider labels reach code samples, including those in tabs", async () => {
  const { container } = await render(
    <>
      <CodeBlock source="depth = 4" />
      <CodeTabs label="Files" files={[{ filename: "depth.py", source: "depth = 4" }]} />
      <CodeBlock source="depth = 4" labels={{ copy: "Tiefe kopieren" }} />
    </>,
    { labels: german },
  );
  expect(container.querySelectorAll("button[aria-pressed]")).toHaveLength(3);
  for (const button of container.querySelectorAll("button[aria-pressed]"))
    expect(button).toHaveTextContent("Zeilen umbrechen");
  await expect.element(page.getByRole("button", { name: "Code kopieren Codebeispiel" })).toBeVisible();
  // The name of a file says more than the provider's general name.
  await expect.element(page.getByRole("button", { name: "Code kopieren depth.py" })).toBeVisible();
  await expect.element(page.getByRole("button", { name: "Tiefe kopieren", exact: true })).toBeVisible();
});

test("the direction warning reads as its label", async () => {
  const { container } = await render(<CodeBlock source={"depth\u202e = 4"} />, {
    labels: { codeBlock: { directionWarning: "Enthält Richtungszeichen." } },
  });
  expect(container.querySelector(".aq-bidi")!.textContent).toBe("Enthält Richtungszeichen.");
});

test("tables sort in the language of the provider", async () => {
  const { container, rerender } = await render(table(), { locale: "sv" });
  const shown = () => Array.from(container.querySelectorAll("tbody th"), (cell) => cell.textContent);
  expect(shown()).toEqual(["Alster", "Zuiderzee", "Ängelholm"]);
  await rerender(table(), { locale: "de" });
  expect(shown()).toEqual(["Alster", "Ängelholm", "Öresund"]);
});

test("counts follow the locale and custom labels receive plain numbers", async () => {
  const rows = Array.from({ length: 12345 }, (_, index) => ({ name: "R" + index }));
  const received: unknown[] = [];
  const show = (labels?: TableLabels) => (
    <DataTable
      caption="Readings"
      columns={[{ id: "name", label: "Reading", value: (row) => row.name }]}
      rows={rows}
      getId={(row) => row.name}
      rowLabel={(row) => "Select " + row.name}
      defaultSelection={rows.slice(0, 1234).map((row) => row.name)}
      {...(labels && { labels })}
    />
  );
  const { container, rerender } = await render(show());
  for (const text of [
    "12,345 results",
    "Select all 12,345 matches",
    "1,234 selected",
    "1,224 off this page",
    "Page 1 of 1,235",
  ])
    expect(words(container)).toContain(text);
  await rerender(show(), { locale: "de" });
  expect(words(container)).toContain("12.345 results");
  expect(words(container)).toContain("Page 1 of 1.235");
  await rerender(show({ count: (n) => (received.push(n), "Many") }), { locale: "de" });
  expect(words(container)).toContain("Many");
  expect(received[0]).toBe(12345);
});
