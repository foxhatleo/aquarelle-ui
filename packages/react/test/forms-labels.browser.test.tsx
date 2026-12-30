import { expect, test } from "vitest";
import { page } from "vitest/browser";

import {
  AsyncChoice,
  DateRange,
  ErrorSummary,
  SaveBar,
  UploadQueue,
  type UploadItem,
  type UploadStatus,
} from "../src/forms/index.js";
import type { Labels } from "../src/index.js";
import { partsOfDate } from "./dates.js";
import { render } from "./render.js";

const noop = () => {};
const item = (name: string, status: UploadStatus): UploadItem => ({
  id: name,
  file: new File(["1"], name),
  status,
  progress: 0,
});
const queue = (items: UploadItem[], labels = {}) => (
  <UploadQueue
    label="Photos"
    labels={labels}
    items={items}
    onAdd={noop}
    onCancel={noop}
    onRetry={noop}
    onRemove={noop}
    onReset={noop}
  />
);
const button = (name: string) => page.getByRole("button", { name, exact: true });
const files = [item("a.csv", "failed"), item("b.csv", "uploading")];

test("translations put the file name where the language needs it", async () => {
  const labels: Labels = {
    uploadQueue: {
      retry: "再試行",
      cancel: "中止",
      remove: "削除",
      retryFile: (name) => `${name} を再試行`,
      cancelFile: (name) => `${name} を中止`,
      removeFile: (name) => `${name} を削除`,
    },
  };
  const { rerender } = await render(queue(files), { labels });
  await expect.element(button("a.csv を再試行")).toBeVisible();
  await expect.element(button("a.csv を削除")).toBeVisible();
  await expect.element(button("b.csv を中止")).toBeVisible();
  // The queue wins over the provider, and what it leaves out still comes from there.
  await rerender(queue(files, { retryFile: (name: string) => `${name} をもう一度再試行` }));
  await expect.element(button("a.csv をもう一度再試行")).toBeVisible();
  await expect.element(button("a.csv を削除")).toBeVisible();
});

test("the name of an action follows its renamed word", async () => {
  await render(queue(files, { retry: "Erneut versuchen", cancel: "Abbrechen" }));
  await expect.element(button("Erneut versuchen a.csv")).toBeVisible();
  await expect.element(button("Abbrechen b.csv")).toBeVisible();
  await expect.element(button("Remove a.csv")).toBeVisible();
});

test("announced counts use the digits of the provider's locale", async () => {
  const names = ["a", "b", "c", "d"];
  const { rerender } = await render(queue([]), { locale: "ar-EG" });
  await rerender(queue(names.map((name) => item(name, "complete"))));
  await expect.element(page.getByRole("status")).toHaveTextContent("٤ files complete");
});

test("one provider translates every form component, and each can replace a text", async () => {
  const labels: Labels = {
    dateField: { calendar: "Kalender", empty: "Ohne Datum" },
    dateRange: { start: "Von", end: "Bis", empty: "Kein Datum" },
    errorSummary: { title: "Bitte prüfen" },
    saveBar: { save: "Speichern", reset: "Zurücksetzen" },
    asyncChoice: { search: "Suchen", selected: (name) => `${name} ist ausgewählt` },
    uploadQueue: { add: "Dateien hinzufügen" },
  };
  const all = (own: { save?: string } = {}) => (
    <form>
      <ErrorSummary errors={[{ id: "period", message: "Fehlt" }]} />
      <DateRange id="period" label="Zeitraum" />
      <AsyncChoice label="Ort" value="x" getChoiceLabel={() => "Hafen"} load={async () => []} />
      {queue([])}
      <SaveBar labels={own} />
    </form>
  );
  const { rerender } = await render(all(), { labels });
  await expect.element(page.getByRole("region", { name: "Bitte prüfen" })).toBeVisible();
  await expect.element(page.getByLabelText("Suchen", { exact: true })).toBeVisible();
  for (const name of ["Von", "Bis"]) {
    expect(partsOfDate(name).elements()).toHaveLength(3);
    await expect.element(partsOfDate(name).first()).toHaveAttribute("aria-valuetext", "Kein Datum");
  }
  await expect.element(button("Kalender")).toHaveAccessibleDescription("Kein Datum");
  await expect.element(page.getByText("Hafen ist ausgewählt")).toBeVisible();
  expect(page.getByText("Hafen", { exact: true }).element().localName).toBe("bdi");
  await expect.element(page.getByText("Dateien hinzufügen")).toBeVisible();
  await expect.element(button("Speichern")).toBeVisible();
  await rerender(all({ save: "Plan speichern" }));
  await expect.element(button("Plan speichern")).toBeVisible();
  await expect.element(button("Zurücksetzen")).toBeVisible();
  // A single summary has its own heading as a prop, like other visible headings.
  await rerender(<ErrorSummary title="Zwei Felder fehlen" errors={[{ id: "a", message: "Fehlt" }]} />);
  await expect.element(page.getByRole("region", { name: "Zwei Felder fehlen" })).toBeVisible();
});
