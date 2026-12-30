import { expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import {
  ConfirmDialog,
  NotificationQueue,
  type ConfirmDialogProps,
  type NotificationQueueProps,
} from "../src/feedback/index.js";
import type { Labels } from "../src/index.js";
import { render } from "./render.js";

const button = (name: string) => page.getByRole("button", { name, exact: true });
const german = {
  confirmDialog: {
    cancel: "Abbrechen",
    pending: "Wird ausgeführt…",
    complete: "Fertig",
    slow: "Das dauert länger.",
    hide: "Ausblenden",
    resume: "Details anzeigen",
    error: "Nicht abgeschlossen.",
  },
  notificationQueue: {
    label: "Mitteilungen",
    dismiss: (message) => (message === undefined ? "Schließen" : message + " schließen"),
    empty: "Keine Mitteilungen",
  },
} satisfies Labels;

test("a confirmation speaks the language of its provider in every state", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  onTestFinished(() => void vi.useRealTimers());
  let settle: (ok: boolean) => void = () => {};
  const props: ConfirmDialogProps = {
    title: "Station löschen?",
    children: "Die Messwerte bleiben im Archiv.",
    confirmLabel: "Löschen",
    opened: true,
    onOpenedChange: () => {},
    onError: () => {},
    onConfirm: () => new Promise((done, fail) => (settle = (ok) => (ok ? done() : fail(new Error("Offline"))))),
    labels: { hide: "Dialog ausblenden", pending: undefined as never },
  };
  await render(<ConfirmDialog {...props} />, { labels: german });
  await expect.element(button("Abbrechen")).toBeVisible();
  await userEvent.click(button("Löschen"));
  await expect.element(page.getByRole("status")).toHaveTextContent("Wird ausgeführt…");
  vi.advanceTimersByTime(5000);
  await expect.element(page.getByRole("status")).toHaveTextContent("Das dauert länger.");
  await userEvent.click(button("Dialog ausblenden"));
  await userEvent.click(button("Details anzeigen"));
  settle(false);
  await expect.element(page.getByRole("alert")).toHaveTextContent("Nicht abgeschlossen.");
  await userEvent.click(button("Löschen"));
  settle(true);
  await expect.element(page.getByRole("status")).toHaveTextContent("Fertig");
});

test("a queue speaks the language of its provider and can replace single words", async () => {
  const props: NotificationQueueProps = {
    defaultItems: [
      { id: "a", message: "Notiz gespeichert", tone: "neutral" },
      { id: "b", message: <em>Notiz</em>, tone: "neutral" },
    ],
  };
  const { rerender } = await render(<NotificationQueue {...props} />, { labels: german });
  await expect.element(page.getByRole("list", { name: "Mitteilungen" })).toBeVisible();
  await expect.element(button("Notiz gespeichert schließen")).toBeVisible();
  // Only plain text can become part of a name.
  await expect.element(button("Schließen")).toBeVisible();
  await rerender(<NotificationQueue {...props} label="Notizen" labels={{ empty: "Alles erledigt" }} />);
  await expect.element(page.getByRole("list", { name: "Notizen" })).toBeVisible();
  for (const name of ["Notiz gespeichert schließen", "Schließen"]) {
    (button(name).element() as HTMLElement).focus();
    await userEvent.keyboard("{Enter}");
  }
  await expect.element(page.getByRole("list")).toHaveTextContent("Alles erledigt");
});
