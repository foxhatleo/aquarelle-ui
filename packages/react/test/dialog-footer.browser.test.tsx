import { expect, onTestFinished, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import "../src/styles/styles.css";
import { Button, Drawer, Modal, Stack, TextInput } from "../src/index.js";
import { render } from "./render.js";

const button = (name: string) => page.getByRole("button", { name, exact: true });
const box = (node: Element) => node.getBoundingClientRect();
async function viewport(width: number, height: number) {
  const { innerWidth, innerHeight } = window;
  onTestFinished(() => page.viewport(innerWidth, innerHeight));
  await page.viewport(width, height);
}
const footer = () => document.querySelector(".aq-dialog-footer")!;
const column = ".column { display: flex; flex-direction: column } .rest { flex-grow: 1 }";
const kinds = { Modal, Drawer };

for (const [name, Surface] of Object.entries(kinds))
  for (const [width, height, actions] of [
    [375, 667, ["Cancel", "Import"]],
    // The buttons wrap and make the footer taller.
    [320, 480, ["Cancel", "Save for later", "Import and close"]],
  ] as const)
    test(`each field of a long ${name} stays clear of its footer at ${width}px`, async () => {
      await viewport(width, height);
      await render(
        <Surface
          title="Review import"
          defaultOpened
          classNames={name === "Drawer" ? { content: "column", body: "column rest" } : {}}
        >
          <style>{column}</style>
          <Stack>
            {Array.from({ length: 16 }, (_, i) => (
              <TextInput key={i} data-autofocus={i === 0 || undefined} label={"Reading " + i} />
            ))}
          </Stack>
          <div className="aq-dialog-footer">
            {actions.map((action) => (
              <Button key={action}>{action}</Button>
            ))}
          </div>
        </Surface>,
      );
      await expect.element(page.getByLabelText("Reading 15")).toBeInTheDocument();
      const inputs = Array.from(document.querySelectorAll("input"));
      await expect.poll(() => document.activeElement).toBe(inputs[0]);
      const shown = (input: Element) => {
        const { top, bottom } = box(input);
        const header = document.querySelector("[role=dialog] header")!;
        return [top >= box(header).bottom, bottom <= box(footer()).top];
      };
      for (const [key, order] of [
        ["{Tab}", inputs],
        ["{Shift>}{Tab}{/Shift}", inputs.toReversed()],
      ] as const)
        for (const input of order) {
          if (document.activeElement !== input) await userEvent.keyboard(key);
          expect(document.activeElement).toBe(input);
          await expect.poll(() => shown(input)).toEqual([true, true]);
        }
    });

for (const [name, Surface] of Object.entries(kinds))
  for (const dir of ["ltr", "rtl"])
    test(`the footer of a ${name} covers its ${dir} edges, whatever the padding`, async () => {
      document.documentElement.dir = dir;
      onTestFinished(() => document.documentElement.removeAttribute("dir"));
      await render(
        <Surface
          title="Filters"
          padding="xl"
          defaultOpened
          classNames={name === "Drawer" ? { content: "column", body: "column rest" } : {}}
        >
          <style>{column}</style>
          Coastal stations only
          <div className="aq-dialog-footer">
            <Button>Done</Button>
          </div>
        </Surface>,
      );
      await expect.element(button("Done")).toBeVisible();
      const panel = box(page.getByRole("dialog").element());
      const row = box(footer());
      expect([row.left, row.right, row.bottom].map(Math.round)).toEqual(
        [panel.left, panel.right, panel.bottom].map(Math.round),
      );
      const done = box(button("Done").element());
      expect(dir === "ltr" ? panel.right - done.right : done.left - panel.left).toBeCloseTo(32, 0);
      expect(panel.bottom - done.bottom).toBeCloseTo(32, 0);
    });

test("a click on a control beside the footer does not move it away", async () => {
  await viewport(375, 667);
  await render(
    <Modal title="Review import" defaultOpened>
      {Array.from({ length: 30 }, (_, i) => (
        <p key={i}>
          <button>Reading {i}</button>
        </p>
      ))}
      <div className="aq-dialog-footer">
        <Button>Import</Button>
      </div>
    </Modal>,
  );
  await expect.element(button("Import")).toBeVisible();
  const panel = page.getByRole("dialog").element();
  const near = button("Reading 25").element();
  // Its top edge shows above the footer and the rest is behind it. WebKit scrolls to whole pixels, so leave a few.
  panel.scrollTop = box(near).top - box(footer()).top + 8;
  const before = panel.scrollTop;
  let clicks = 0;
  near.addEventListener("click", () => clicks++);
  await userEvent.click(near, { position: { x: 5, y: 2 } });
  expect([panel.scrollTop, clicks]).toEqual([before, 1]);
});
