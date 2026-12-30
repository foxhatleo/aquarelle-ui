import type { ReactNode } from "react";
import { expect, onTestFinished, test } from "vitest";
import { page } from "vitest/browser";

import "../src/feedback/styles.css";
import "../src/workspace/styles.css";
import { ConfirmDialog } from "../src/feedback/index.js";
import { Button, Drawer, Modal, Stack } from "../src/index.js";
import { CommandPalette } from "../src/workspace/index.js";
import { render } from "./render.js";

const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
const line = (element: Element) => {
  const range = document.createRange();
  range.selectNodeContents(element);
  return range.getClientRects()[0]!;
};
const middle = ({ top, height }: DOMRect) => top + height / 2;
const long = "Delete every observation of the northern stations from the year before the survey began?";
const run = () => {};
const body = (
  <>
    <Stack className="content">
      <div className="item">18 records are ready.</div>
      <div className="item">Two of them have no date.</div>
    </Stack>
    <div className="aq-dialog-footer">
      <Button>Import</Button>
    </div>
  </>
);
const dialogs: Record<string, (title: string) => ReactNode> = {
  Modal: (title) => (
    <Modal title={title} defaultOpened>
      {body}
    </Modal>
  ),
  Drawer: (title) => (
    <Drawer title={title} defaultOpened>
      {body}
    </Drawer>
  ),
  ConfirmDialog: (title) => (
    <ConfirmDialog title={title} confirmLabel="Delete" defaultOpened onConfirm={run}>
      <div className="content item">This cannot be undone.</div>
    </ConfirmDialog>
  ),
  CommandPalette: (title) => (
    <CommandPalette title={title} defaultOpened commands={[{ id: "print", label: "Print report", run }]} />
  ),
};
const first: Record<string, string> = { CommandPalette: "[role=dialog] .aq-field" };

for (const [name, show] of Object.entries(dialogs))
  for (const direction of ["ltr", "rtl"] as const)
    test(`a ${name} keeps its parts closer to each other than to its edge in ${direction}`, async () => {
      const { innerWidth, innerHeight } = window;
      onTestFinished(() => page.viewport(innerWidth, innerHeight));
      await page.viewport(500, 700);
      for (const title of ["Import", long]) {
        const { unmount } = await render(show(title), { direction });
        await expect.element(page.getByRole("dialog")).toBeVisible();
        const [panel, heading, content] = ["[role=dialog]", ".aq-dialog-title", first[name] ?? ".content"].map(box);
        const start = (rect: DOMRect) =>
          Math.round(direction === "ltr" ? rect.left - panel!.left : panel!.right - rect.right);
        const end = (rect: DOMRect) =>
          Math.round(direction === "ltr" ? panel!.right - rect.right : rect.left - panel!.left);
        expect(Math.round(heading!.top - panel!.top)).toBe(16);
        expect([start(heading!), start(content!), end(content!)]).toEqual([16, 16, 16]);
        expect(content!.top - heading!.bottom).toBeCloseTo(8, 0);
        // The cross is level with the first line, and about as far from the edge as the words.
        const cross = box("[role=dialog] header button svg");
        const words = line(document.querySelector(".aq-dialog-title")!);
        expect(Math.abs(middle(cross) - middle(words))).toBeLessThanOrEqual(1);
        expect(end(box("[role=dialog] header button path"))).toBeGreaterThanOrEqual(15);
        expect(end(box("[role=dialog] header button path"))).toBeLessThanOrEqual(17);
        const items = Array.from(document.querySelectorAll(".item"), (item) => item.getBoundingClientRect());
        for (const [i, item] of items.entries()) if (i) expect(item.top - items[i - 1]!.bottom).toBeCloseTo(12, 0);
        const button = document.querySelector(".aq-dialog-footer button:last-of-type");
        if (button) expect(button.getBoundingClientRect().top - items.at(-1)!.bottom).toBeCloseTo(12, 0);
        const last = button ?? document.querySelector("[role=option]:last-child")!;
        if (name !== "Drawer") expect(panel!.bottom - last.getBoundingClientRect().bottom).toBeCloseTo(16, 0);
        await unmount();
      }
    });
