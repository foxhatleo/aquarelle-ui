import { useEffect, useRef, useState, type ReactNode } from "react";
import { expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { ConfirmDialog } from "../src/feedback/index.js";
import {
  Button,
  Drawer,
  DrawerRoot,
  HoverCard,
  Menu,
  MenuTarget,
  Modal,
  ModalRoot,
  Popover,
  PopoverTarget,
} from "../src/index.js";
import { AppShell, CommandPalette } from "../src/workspace/index.js";

import "../src/workspace/styles.css";
import { render } from "./render.js";

// WebKit leaves a clicked button unfocused, so every test here uses a real pointer. Firefox moves it slowly on a busy
// machine.
vi.setConfig({ testTimeout: 20000 });
const button = (name: string) => page.getByRole("button", { name, exact: true });
const shown = (selector: string) =>
  Array.from(document.querySelectorAll(selector)).filter((node) => node.checkVisibility({ opacityProperty: true }));
const dialogs = () => shown("[role=dialog]");
const surfaces = () => shown("[role=dialog],[role=menu]");
const trigger = (props: object) => <Button {...props}>Open</Button>;

const clicked: Record<string, ReactNode> = {
  Modal: <Modal title="Station" renderTrigger={trigger} />,
  Drawer: <Drawer title="Station" renderTrigger={trigger} />,
  ModalRoot: (
    <ModalRoot renderTrigger={trigger}>
      <Modal.Content>
        <Modal.Body>North Jetty</Modal.Body>
      </Modal.Content>
    </ModalRoot>
  ),
  DrawerRoot: (
    <DrawerRoot renderTrigger={trigger}>
      <Drawer.Content>
        <Drawer.Body>North Jetty</Drawer.Body>
      </Drawer.Content>
    </DrawerRoot>
  ),
  CommandPalette: <CommandPalette commands={[]} renderTrigger={trigger} />,
  ConfirmDialog: (
    <ConfirmDialog title="Archive?" confirmLabel="Archive" onConfirm={() => {}} renderTrigger={trigger}>
      It stays in the archive.
    </ConfirmDialog>
  ),
  Menu: (
    <Menu>
      <Menu.Target>
        <Button>Open</Button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item>Edit</Menu.Item>
      </Menu.Dropdown>
    </Menu>
  ),
  Popover: (
    <Popover>
      <Popover.Target>
        <Button>Open</Button>
      </Popover.Target>
      <Popover.Dropdown>North Jetty</Popover.Dropdown>
    </Popover>
  ),
  "Menu with a flat target": (
    <Menu>
      <MenuTarget>
        <Button>Open</Button>
      </MenuTarget>
      <Menu.Dropdown>
        <Menu.Item>Edit</Menu.Item>
      </Menu.Dropdown>
    </Menu>
  ),
  "Popover that holds focus": (
    <Popover trapFocus returnFocus>
      <PopoverTarget>
        <Button>Open</Button>
      </PopoverTarget>
      <Popover.Dropdown>
        <button>Edit</button>
      </Popover.Dropdown>
    </Popover>
  ),
};
for (const [name, ui] of Object.entries(clicked))
  test(`focus returns to the clicked opener of a ${name}`, async () => {
    await render(ui);
    await userEvent.click(button("Open"));
    await expect.poll(surfaces).toHaveLength(1);
    // A menu hears Escape only once a timer has moved focus into it. A plain popover leaves focus where it was.
    if (name !== "Popover") await expect.poll(() => surfaces()[0]?.contains(document.activeElement)).toBe(true);
    await userEvent.keyboard("{Escape}");
    await expect.poll(surfaces).toHaveLength(0);
    await expect.element(button("Open")).toHaveFocus();
  });

test("focus returns to the clicked opener after Cancel and in a nested dialog", async () => {
  await render(
    <Drawer title="Edit station" renderTrigger={trigger}>
      <ConfirmDialog
        title="Remove?"
        confirmLabel="Confirm"
        onConfirm={() => {}}
        renderTrigger={(props) => <Button {...props}>Remove</Button>}
      >
        Its readings stay.
      </ConfirmDialog>
    </Drawer>,
  );
  await userEvent.click(button("Open"));
  await userEvent.click(button("Remove"));
  await expect.element(button("Cancel")).toHaveFocus();
  await userEvent.click(button("Cancel"));
  await expect.poll(dialogs).toHaveLength(1);
  await expect.element(button("Remove")).toHaveFocus();
  await userEvent.click(button("Remove"));
  await expect.element(button("Cancel")).toHaveFocus();
  await userEvent.click(button("Confirm"));
  await expect.poll(dialogs).toHaveLength(1);
  await expect.element(button("Remove")).toHaveFocus();
});

test("focus returns to the page's navigation button on a narrow screen", async () => {
  const { innerWidth, innerHeight } = window;
  onTestFinished(() => page.viewport(innerWidth, innerHeight));
  await page.viewport(420, 800);
  await render(<AppShell sidebar={<a href="#map">Map</a>}>Readings</AppShell>);
  await userEvent.click(button("Navigation"));
  await expect.poll(dialogs).toHaveLength(1);
  await userEvent.keyboard("{Escape}");
  await expect.poll(dialogs).toHaveLength(0);
  await expect.element(button("Navigation")).toHaveFocus();
});

function Controlled() {
  const [details, show] = useState(false);
  const [review, open] = useState(false);
  return (
    <>
      <Popover opened={details} onChange={show}>
        <Popover.Target>
          <Button onClick={() => show(!details)}>Details</Button>
        </Popover.Target>
        <Popover.Dropdown>North Jetty</Popover.Dropdown>
      </Popover>
      <Modal title="Review" opened={review} onOpenedChange={open} renderTrigger={trigger} />
    </>
  );
}
test("focus returns when the application owns the state", async () => {
  await render(<Controlled />);
  for (const name of ["Details", "Open"]) {
    await userEvent.click(button(name));
    await expect.poll(dialogs).toHaveLength(1);
    await userEvent.keyboard("{Escape}");
    await expect.poll(dialogs).toHaveLength(0);
    await expect.element(button(name)).toHaveFocus();
  }
});

function FromMenu() {
  const [opened, set] = useState(false);
  return (
    <>
      <Menu>
        <Menu.Target>
          <Button>Open</Button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item onClick={() => set(true)}>Review</Menu.Item>
        </Menu.Dropdown>
      </Menu>
      <Modal title="Review" opened={opened} onClose={() => set(false)} />
    </>
  );
}
test("focus returns to the menu button after a dialog that one of its items opened", async () => {
  await render(<FromMenu />);
  await userEvent.click(button("Open"));
  await userEvent.click(page.getByRole("menuitem", { name: "Review" }));
  await expect.poll(dialogs).toHaveLength(1);
  await userEvent.keyboard("{Escape}");
  await expect.poll(dialogs).toHaveLength(0);
  await expect.element(button("Open")).toHaveFocus();
});

test("an opener may call onClick without its event", async () => {
  await render(
    <Modal title="Review" renderTrigger={({ onClick }) => <Button onClick={() => onClick()}>Open</Button>} />,
  );
  await userEvent.click(button("Open"));
  await expect.poll(dialogs).toHaveLength(1);
});

function Later() {
  const [opened, set] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <>
      <span onPointerMove={() => (timer.current ??= setTimeout(() => set(true), 50))}>Start</span>
      <Modal title="Session ends soon" opened={opened} onClose={() => set(false)} />
    </>
  );
}
const start = () => page.getByText("Start", { exact: true });
const unasked: Record<string, { ui: ReactNode; open: () => Promise<void> }> = {
  "a shortcut": {
    ui: <CommandPalette shortcut commands={[]} />,
    open: () => userEvent.keyboard("{Control>}k{/Control}"),
  },
  "a timer": { ui: <Later />, open: () => userEvent.hover(start()) },
  "a right-click": {
    ui: (
      <Popover>
        <Popover.ContextMenu>
          <span>Start</span>
        </Popover.ContextMenu>
        <Popover.Dropdown>North Jetty</Popover.Dropdown>
      </Popover>
    ),
    open: () => userEvent.click(start(), { button: "right" }),
  },
  "a hovered menu": {
    ui: (
      <Menu trigger="hover" trapFocus={false}>
        <Menu.Target>
          <button>Start</button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item>Edit</Menu.Item>
        </Menu.Dropdown>
      </Menu>
    ),
    open: () => userEvent.hover(start()),
  },
  "a hovered card": {
    ui: (
      <HoverCard>
        <HoverCard.Target>
          <button>Start</button>
        </HoverCard.Target>
        <HoverCard.Dropdown>North Jetty</HoverCard.Dropdown>
      </HoverCard>
    ),
    open: () => userEvent.hover(start()),
  },
};
for (const [name, { ui, open }] of Object.entries(unasked))
  test(`${name} leaves focus where the last click put it`, async () => {
    const saved = vi.fn();
    await render(
      <>
        <button>Save</button>
        {ui}
      </>,
    );
    await userEvent.click(button("Save"));
    // The button in Chromium and Firefox, the page in WebKit. A right-click on text moves it to the page everywhere.
    const before = document.activeElement;
    button("Save").element().addEventListener("focus", saved);
    await open();
    await expect.poll(surfaces).toHaveLength(1);
    expect(saved).not.toHaveBeenCalled();
    await userEvent.keyboard("{Escape}");
    await expect.poll(surfaces).toHaveLength(0);
    await expect.poll(() => [before, document.body]).toContain(document.activeElement);
  });

test("an opener that refuses focus leaves it in the editor", async () => {
  await render(
    <>
      <input aria-label="Note" />
      <Popover>
        <Popover.Target>
          <button onMouseDown={(event) => event.preventDefault()}>Open</button>
        </Popover.Target>
        <Popover.Dropdown>North Jetty</Popover.Dropdown>
      </Popover>
    </>,
  );
  await userEvent.click(page.getByLabelText("Note"));
  await userEvent.click(button("Open"));
  await expect.poll(dialogs).toHaveLength(1);
  await expect.element(page.getByLabelText("Note")).toHaveFocus();
});
