import type { ReactNode } from "react";
import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { ColorInput, Drawer, HoverCard, Modal, Popover, Select, type ColorInputProps } from "../src/index.js";
import { render } from "./render.js";

const shown = (id: string) => {
  const node = document.querySelector(`[data-testid=${id}]`);
  return !!node?.checkVisibility();
};
const dialogs = () => Array.from(document.querySelectorAll("[aria-modal=true]")).filter((el) => el.checkVisibility());
const focus = (name: string) =>
  (page.getByRole("button", { name, exact: true }).element() as HTMLElement).focus({ preventScroll: true });
function repeatEscape() {
  const init = { key: "Escape", repeat: true, bubbles: true, composed: true };
  (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent("keydown", init));
}
const panel = <span data-testid="panel">Measured below chart datum.</span>;

const surfaces: Record<string, { ui: ReactNode; open: () => Promise<void> }> = {
  "a popover": {
    ui: (
      <Popover>
        <Popover.Target>
          <button>Help</button>
        </Popover.Target>
        <Popover.Dropdown>{panel}</Popover.Dropdown>
      </Popover>
    ),
    open: () => userEvent.click(page.getByRole("button", { name: "Help" })),
  },
  "a popover that holds focus": {
    ui: (
      <Popover trapFocus>
        <Popover.Target>
          <button>Help</button>
        </Popover.Target>
        <Popover.Dropdown>
          {panel}
          <button>Read more</button>
        </Popover.Dropdown>
      </Popover>
    ),
    async open() {
      focus("Help");
      await userEvent.keyboard("{Enter}");
      await expect.element(page.getByRole("button", { name: "Read more" })).toHaveFocus();
    },
  },
  "a context popover": {
    ui: (
      <Popover>
        <Popover.ContextMenu>
          <button>Help</button>
        </Popover.ContextMenu>
        <Popover.Dropdown>{panel}</Popover.Dropdown>
      </Popover>
    ),
    open: () => userEvent.click(page.getByRole("button", { name: "Help" }), { button: "right" }),
  },
  "a hover card": {
    ui: (
      <HoverCard>
        <HoverCard.Target>
          <button>Help</button>
        </HoverCard.Target>
        <HoverCard.Dropdown>{panel}</HoverCard.Dropdown>
      </HoverCard>
    ),
    open: () => userEvent.hover(page.getByRole("button", { name: "Help" })),
  },
  "an observed hover card": {
    ui: (
      <HoverCard onOpenedChange={() => {}}>
        <HoverCard.Target>
          <button>Help</button>
        </HoverCard.Target>
        <HoverCard.Dropdown>{panel}</HoverCard.Dropdown>
      </HoverCard>
    ),
    open: () => userEvent.hover(page.getByRole("button", { name: "Help" })),
  },
};
for (const [name, { ui, open }] of Object.entries(surfaces)) {
  for (const Panel of [Modal, Drawer])
    test(`Escape closes ${name} before its ${Panel === Modal ? "modal" : "drawer"}`, async () => {
      await render(
        <Panel title="Edit station" defaultOpened>
          {ui}
        </Panel>,
      );
      await expect.element(page.getByRole("button", { name: "Help" })).toBeVisible();
      await open();
      await expect.poll(() => shown("panel")).toBe(true);
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => shown("panel")).toBe(false);
      repeatEscape();
      expect(dialogs()).toHaveLength(1);
      await userEvent.keyboard("{Escape}");
      await expect.poll(dialogs).toHaveLength(0);
    });
  test(`Escape closes ${name} on a page`, async () => {
    await render(ui);
    await open();
    await expect.poll(() => shown("panel")).toBe(true);
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => shown("panel")).toBe(false);
  });
}

const colors = {
  plain: {},
  observed: { onDropdownChange: () => {} },
  "with a swatch list only": { withPicker: false, swatches: ["#0000ff"] },
} satisfies Record<string, ColorInputProps>;
const pickers = () =>
  Array.from(document.querySelectorAll(".mantine-ColorInput-dropdown")).filter((el) => el.checkVisibility());
for (const [name, props] of Object.entries(colors))
  test(`Escape closes a color picker before its dialog: ${name}`, async () => {
    await render(
      <Modal title="Edit station" defaultOpened>
        <ColorInput label="Marker" {...props} />
      </Modal>,
    );
    const field = page.getByRole("textbox", { name: "Marker" });
    await userEvent.click(field);
    await expect.poll(pickers).toHaveLength(1);
    await userEvent.keyboard("{Escape}");
    await expect.poll(pickers).toHaveLength(0);
    repeatEscape();
    expect(dialogs()).toHaveLength(1);
    await expect.element(field).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(pickers).toHaveLength(1);
    await userEvent.keyboard("{Escape}");
    await userEvent.keyboard("{Escape}");
    await expect.poll(dialogs).toHaveLength(0);
  });
for (const [name, props] of Object.entries({
  "read-only": { readOnly: true },
  "without a picker": { withPicker: false },
} satisfies Record<string, ColorInputProps>))
  test(`a color field ${name} leaves Escape to its dialog`, async () => {
    const change = vi.fn();
    await render(
      <Modal title="Edit station" defaultOpened>
        <ColorInput label="Marker" onDropdownChange={change} {...props} />
      </Modal>,
    );
    await userEvent.click(page.getByRole("textbox", { name: "Marker" }));
    await userEvent.keyboard("{Escape}");
    await expect.poll(dialogs).toHaveLength(0);
    expect(change).not.toHaveBeenCalled();
  });

test("a color picker pinned open leaves Escape to its dialog", async () => {
  await render(
    <Modal title="Edit station" defaultOpened>
      <ColorInput label="Marker" dropdownOpened />
    </Modal>,
  );
  await expect.poll(pickers).toHaveLength(1);
  await userEvent.keyboard("{Escape}");
  await expect.poll(dialogs).toHaveLength(0);
});

test("each surface reports one dismissal, and a composed character is not one", async () => {
  const log: string[] = [];
  const note = (name: string) => (value?: unknown) => log.push(value === undefined ? name : `${name} ${value}`);
  await render(
    <>
      <Popover trapFocus onChange={note("popover")} onClose={note("closed")} onDismiss={note("dismissed")}>
        <Popover.Target>
          <button>Rename</button>
        </Popover.Target>
        <Popover.Dropdown>
          <input aria-label="New name" />
        </Popover.Dropdown>
      </Popover>
      <HoverCard onClose={note("card closed")} onDismiss={note("card dismissed")}>
        <HoverCard.Target>
          <button>Tide</button>
        </HoverCard.Target>
        <HoverCard.Dropdown>{panel}</HoverCard.Dropdown>
      </HoverCard>
      <ColorInput label="Marker" onDropdownChange={note("picker")} />
    </>,
  );
  const compose = () => {
    for (const init of [{ isComposing: true }, { keyCode: 229 }])
      document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, ...init }));
  };
  focus("Rename");
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByLabelText("New name")).toHaveFocus();
  compose();
  expect(log.splice(0)).toEqual(["popover true"]);
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByRole("button", { name: "Rename" })).toHaveFocus();
  await expect.poll(() => log.toSorted()).toEqual(["closed", "dismissed", "popover false"]);
  log.length = 0;

  await userEvent.hover(page.getByRole("button", { name: "Tide" }));
  await expect.poll(() => shown("panel")).toBe(true);
  await userEvent.keyboard("{Escape}{Escape}");
  await expect.poll(() => shown("panel")).toBe(false);
  expect(log.splice(0).toSorted()).toEqual(["card closed", "card dismissed"]);

  await userEvent.click(page.getByRole("textbox", { name: "Marker" }));
  await expect.poll(pickers).toHaveLength(1);
  compose();
  expect(log.splice(0)).toEqual(["picker true"]);
  await userEvent.keyboard("{Escape}{Escape}");
  await expect.poll(pickers).toHaveLength(0);
  expect(log).toEqual(["picker false"]);
});

test("a list inside a popover closes first", async () => {
  await render(
    <Popover defaultOpened>
      <Popover.Target>
        <button>Filter</button>
      </Popover.Target>
      <Popover.Dropdown>
        {panel}
        <Select label="Region" data={["North"]} comboboxProps={{ withinPortal: false }} />
      </Popover.Dropdown>
    </Popover>,
  );
  await userEvent.click(page.getByRole("combobox", { name: "Region" }));
  await expect.element(page.getByRole("option", { name: "North" })).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => page.getByRole("option", { name: "North" }).query()).toBeNull();
  expect(shown("panel")).toBe(true);
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => shown("panel")).toBe(false);
});

test("a dialog opened from a popover closes first, even when both start open", async () => {
  await render(
    <Popover defaultOpened>
      <Popover.Target>
        <button>Filter</button>
      </Popover.Target>
      <Popover.Dropdown>
        {panel}
        <Modal title="Regions" defaultOpened>
          North
        </Modal>
      </Popover.Dropdown>
    </Popover>,
  );
  await expect.poll(dialogs).toHaveLength(1);
  await userEvent.keyboard("{Escape}");
  await expect.poll(dialogs).toHaveLength(0);
  expect(shown("panel")).toBe(true);
});

test("a popover that opts out leaves Escape to its dialog", async () => {
  await render(
    <Modal title="Edit station" defaultOpened>
      <Popover defaultOpened closeOnEscape={false}>
        <Popover.Target>
          <button>Help</button>
        </Popover.Target>
        <Popover.Dropdown>{panel}</Popover.Dropdown>
      </Popover>
    </Modal>,
  );
  await expect.poll(() => shown("panel")).toBe(true);
  await userEvent.keyboard("{Escape}");
  await expect.poll(dialogs).toHaveLength(0);
});
