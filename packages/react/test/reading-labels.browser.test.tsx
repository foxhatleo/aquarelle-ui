import { expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import "../src/code/styles.css";
import "../src/editorial/styles.css";
import { CodeBlock, DiffViewer, LogViewer } from "../src/code/index.js";
import { ReadingProgress, TableOfContents } from "../src/editorial/index.js";
import type { Labels } from "../src/index.js";
import { render } from "./render.js";

const button = (name: string) => page.getByRole("button", { name, exact: true });
const german = {
  codeBlock: {
    wrap: "Zeilen umbrechen",
    copy: "Code kopieren",
    copySample: (sample, copy) => `${sample}: ${copy}`,
    copied: "Kopiert",
    failed: "Markieren Sie den Code und kopieren Sie ihn selbst.",
    directionWarning: "Enthält Richtungszeichen.",
    region: "Codebeispiel",
  },
  logViewer: {
    copy: "Protokoll kopieren",
    copyVisible: "Sichtbare Zeilen kopieren",
    region: "Protokoll",
    range: (visible, total) => `Letzte ${visible} von ${total}`,
  },
  tableOfContents: { label: "Auf dieser Seite" },
  readingProgress: { label: "Lesefortschritt" },
} satisfies Labels;
const lines = Array.from({ length: 1500 }, (_, i) => "Station " + (i + 1));

test("code and diffs speak the language of their provider in every state", async () => {
  const write = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
  onTestFinished(() => write.mockRestore());
  const { container } = await render(
    <>
      <CodeBlock source={"depth\u202e = 4"} />
      <DiffViewer filename="tiefe.txt" source={"-61\n+16"} />
    </>,
    { labels: german },
  );
  await expect.element(page.getByText("Enthält Richtungszeichen.")).toBeVisible();
  await expect.element(button("Codebeispiel: Code kopieren")).toBeVisible();
  await userEvent.click(button("tiefe.txt: Code kopieren"));
  await expect.element(page.getByRole("status").nth(1)).toHaveTextContent("Kopiert");
  write.mockRejectedValue(new Error("Denied"));
  await userEvent.click(button("Codebeispiel: Code kopieren"));
  await expect.element(page.getByRole("status").first()).toHaveTextContent(german.codeBlock.failed);
  expect(container.textContent).not.toMatch(/Copy|Copied|Wrap|Select|sample/);
});

test("a log speaks the language of its provider and can replace single words", async () => {
  const { container, rerender } = await render(<LogViewer lines={lines} limit={12} />, { labels: german });
  await expect.element(button("Sichtbare Zeilen kopieren")).toBeVisible();
  // Its label receives plain numbers.
  await expect.element(page.getByText("Letzte 12 von 1500")).toBeVisible();
  await expect.element(page.getByText("Protokoll", { exact: true })).toBeVisible();
  // The other words are those of every code sample.
  await expect.element(button("Zeilen umbrechen")).toBeVisible();
  expect(container.textContent).not.toMatch(/Copy|Wrap|Last|Log/);
  await rerender(<LogViewer lines={lines.slice(0, 3)} />);
  await expect.element(button("Protokoll kopieren")).toBeVisible();
  const own = { copyVisible: "Auszug kopieren", range: undefined as never, wrap: "Umbrechen" };
  await rerender(<LogViewer lines={lines} filename="import.log" labels={own} />);
  await expect.element(button("Auszug kopieren")).toBeVisible();
  await expect.element(button("Umbrechen")).toBeVisible();
  await expect.element(page.getByText("Letzte 200 von 1500")).toBeVisible();
  await expect.element(page.getByText("import.log")).toBeVisible();
});

test("an English log writes its counts as the locale does", async () => {
  const { rerender } = await render(<LogViewer lines={lines} limit={1200} />);
  await expect.element(page.getByText("Last 1,200 of 1,500")).toBeVisible();
  await rerender(<LogViewer lines={lines} limit={1200} />, { locale: "de" });
  await expect.element(page.getByText("Last 1.200 of 1.500")).toBeVisible();
});

test("the contents and the reading progress take their names from the provider", async () => {
  const items = [{ id: "notes", label: "Notizen" }];
  const show = (label?: string) => (
    <>
      <TableOfContents items={items} {...(label !== undefined && { label })} />
      <ReadingProgress articleId="notes" {...(label !== undefined && { label })} />
    </>
  );
  const { rerender } = await render(show(), { labels: german });
  await expect.element(page.getByRole("navigation", { name: "Auf dieser Seite" })).toBeVisible();
  await expect.element(page.getByText("Auf dieser Seite")).toBeVisible();
  await expect.element(page.getByRole("progressbar", { name: "Lesefortschritt" })).toBeVisible();
  await rerender(show("Bericht"));
  await expect.element(page.getByRole("navigation", { name: "Bericht" })).toBeVisible();
  await expect.element(page.getByRole("progressbar", { name: "Bericht" })).toBeVisible();
  await rerender(show(), {});
  await expect.element(page.getByRole("navigation", { name: "On this page" })).toBeVisible();
  await expect.element(page.getByRole("progressbar", { name: "Reading progress" })).toBeVisible();
});
