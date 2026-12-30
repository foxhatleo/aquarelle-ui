import { beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import "../src/data/styles.css";
import "../src/feedback/styles.css";
import { DataTable } from "../src/data/index.js";
import { ConfirmDialog } from "../src/feedback/index.js";
import { Alert, Badge, Button, Group } from "../src/index.js";
import { schemes, token } from "./contrast.js";
import { render } from "./render.js";

const table = (
  <DataTable
    caption="Stations"
    rows={[]}
    columns={[{ id: "name", label: "Station", value: () => "" }]}
    getId={() => ""}
    error={
      <Group>
        Connection lost. <Button>Retry</Button>
      </Group>
    }
  />
);
const dialog = (
  <ConfirmDialog
    defaultOpened
    title="Delete station?"
    confirmLabel="Delete"
    onConfirm={() => Promise.reject(new Error("Offline"))}
    onError={() => {}}
  >
    Its readings stay in the archive.
  </ConfirmDialog>
);
const alert = () => document.querySelector<HTMLElement>("[role=alert]")!;

beforeEach(() => page.viewport(1000, 700));

for (const appearance of schemes)
  test(`a failed table and a failed confirmation carry the same marked message in ${appearance}`, async () => {
    const look = () => {
      const [box, text] = [getComputedStyle(alert()), getComputedStyle(alert().querySelector("svg + *")!)];
      return {
        marks: alert().querySelectorAll("svg[aria-hidden=true]").length,
        mark: getComputedStyle(alert().querySelector("svg")!).color,
        text: [text.color, text.fontSize, text.fontWeight],
        box: [box.backgroundColor, box.borderTopColor, box.borderTopWidth, box.borderRadius],
      };
    };
    const { rerender } = await render(table, { appearance });
    const expected = {
      marks: 1,
      mark: token("--aq-danger"),
      text: [token("--aq-text"), "14px", "400"],
      box: [token("--aq-danger-bg"), token("--aq-danger-border"), "1px", "8px"],
    };
    expect(alert().innerText).toMatch(/^Connection lost\.\s+Retry$/);
    expect(look()).toEqual(expected);
    await rerender(dialog, { appearance });
    await userEvent.click(page.getByRole("button", { name: "Delete", exact: true }));
    await expect.element(page.getByRole("alert")).toBeVisible();
    expect(alert().textContent).toBe("This didn't finish. Try again or cancel.");
    expect(look()).toEqual(expected);
  });

for (const width of [320, 1000])
  test(`a failure keeps the buttons of a confirmation in place at ${width}px`, async () => {
    await page.viewport(width, 700);
    await render(dialog);
    const confirm = page.getByRole("button", { name: "Delete", exact: true });
    await expect.element(confirm).toBeVisible();
    const top = () => confirm.element().getBoundingClientRect().top;
    const before = top();
    await userEvent.click(confirm);
    await expect.element(page.getByRole("alert")).toBeVisible();
    expect(top()).toBe(before);
    const [box, footer] = [alert().getBoundingClientRect(), document.querySelector(".aq-dialog-footer")!];
    expect(box.width).toBeGreaterThan(150);
    // Beside the buttons when there is room, and otherwise below them.
    if (width === 1000) expect(box.top).toBe(before);
    else expect(box.top).toBeGreaterThanOrEqual(confirm.element().getBoundingClientRect().bottom + 8);
    expect(box.bottom).toBeLessThanOrEqual(footer.getBoundingClientRect().bottom);
  });

test("a badge keeps the case of its label", async () => {
  await render(
    <>
      <Badge>Reef</Badge>
      <Badge size="lg" className="large">
        Reef
      </Badge>
      <Alert title="Late" />
    </>,
  );
  const { textTransform, fontSize, fontWeight, letterSpacing } = getComputedStyle(document.querySelector(".aq-badge")!);
  expect([textTransform, fontSize, fontWeight]).toEqual(["none", "12px", "600"]);
  expect(["normal", "0px"]).toContain(letterSpacing);
  expect(getComputedStyle(document.querySelector(".large")!).fontSize).toBe("13px");
});
