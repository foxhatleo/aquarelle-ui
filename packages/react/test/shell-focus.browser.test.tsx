import { useState } from "react";
import { beforeEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import "../src/workspace/styles.css";
import { Button, Modal } from "../src/index.js";
import { AppShell } from "../src/workspace/index.js";
import { render } from "./render.js";

const wide = 1000;
const narrow = 500;
const field = (name: string) => page.getByRole("textbox", { name });
const menu = () => page.getByRole("button", { name: "Navigation" });
const drawer = () => page.getByRole("dialog", { name: "Navigation" });
const links = <a href="#log">Survey log</a>;
const focus = (target: { element: () => Element }) => (target.element() as HTMLElement).focus();
/** Set the width of the shell and let its observers and the render that follows finish. */
async function resize(container: HTMLElement, width: number) {
  container.style.inlineSize = width + "px";
  await settle();
}
async function settle() {
  for (let frame = 0; frame < 3; frame++) await new Promise(requestAnimationFrame);
}
beforeEach(() => page.viewport(1200, 800));

test("a wide shell that starts open leaves focus and its owner alone", async () => {
  const onOpenedChange = vi.fn<(opened: boolean) => void>();
  const { container } = await render(
    <>
      {/* oxlint-disable-next-line jsx-a11y/no-autofocus -- The page chooses where to start. */}
      <input aria-label="Station" autoFocus />
      <AppShell defaultOpened onOpenedChange={onOpenedChange} sidebar={links}>
        Readings
      </AppShell>
    </>,
  );
  await settle();
  await expect.element(field("Station")).toHaveFocus();
  await resize(container, 900);
  await expect.element(field("Station")).toHaveFocus();
  expect(onOpenedChange).not.toHaveBeenCalled();
  // The reader never opened the drawer, so it does not appear once there is room for one.
  await resize(container, narrow);
  await expect.element(menu()).toBeVisible();
  await expect.element(drawer()).not.toBeInTheDocument();
  await expect.element(field("Station")).toHaveFocus();
  expect(onOpenedChange.mock.calls).toEqual([[false]]);
});

test("typing beside a wide shell that its owner keeps open loses no letters", async () => {
  const requests = vi.fn<(opened: boolean) => void>();
  function Page() {
    const [text, write] = useState("");
    return (
      <AppShell opened onOpenedChange={(next) => requests(next)} sidebar={links}>
        <input aria-label="Note" value={text} onChange={(event) => write(event.target.value)} />
      </AppShell>
    );
  }
  await render(<Page />);
  await userEvent.click(field("Note"));
  for (const letter of "abcdef") {
    await userEvent.keyboard(letter);
    await settle();
  }
  await expect.element(field("Note")).toHaveValue("abcdef");
  await expect.element(field("Note")).toHaveFocus();
  expect(requests).not.toHaveBeenCalled();
});

test("focus moves from a rail link to the navigation button when the rail collapses", async () => {
  const { container } = await render(<AppShell sidebar={links}>Readings</AppShell>);
  await settle();
  focus(page.getByRole("link", { name: "Survey log" }));
  await resize(container, narrow);
  await expect.element(menu()).toHaveFocus();
  await expect.element(drawer()).not.toBeInTheDocument();
});

test("focus outside the rail stays where it is when the rail collapses", async () => {
  const { container } = await render(
    <AppShell sidebar={links}>
      <input aria-label="Note" />
    </AppShell>,
  );
  await settle();
  focus(page.getByRole("link", { name: "Survey log" }));
  focus(field("Note"));
  await resize(container, narrow);
  await expect.element(field("Note")).toHaveFocus();
  // A click on the page leaves the link without choosing another control.
  await resize(container, wide);
  focus(page.getByRole("link", { name: "Survey log" }));
  (document.activeElement as HTMLElement).blur();
  await resize(container, narrow);
  expect(document.activeElement).toBe(document.body);
});

test("focus moves from the navigation button to the content when the rail returns", async () => {
  const { container } = await render(<AppShell sidebar={links}>Readings</AppShell>);
  await settle();
  focus(page.getByRole("link", { name: "Survey log" }));
  await resize(container, narrow);
  await expect.element(menu()).toHaveFocus();
  await resize(container, wide);
  const skip = page.getByRole("link", { name: "Skip navigation" }).element() as HTMLAnchorElement;
  expect("#" + document.activeElement?.id).toBe(skip.hash);
  // Focus that had left the button stays away.
  await resize(container, narrow);
  focus(menu());
  (document.activeElement as HTMLElement).blur();
  await resize(container, wide);
  expect(document.activeElement).toBe(document.body);
});

test("focus moves from an open drawer to the content when the rail returns", async () => {
  const onOpenedChange = vi.fn<(opened: boolean) => void>();
  const { container } = await render(
    <AppShell sidebar={links} onOpenedChange={onOpenedChange}>
      Readings
    </AppShell>,
  );
  await resize(container, narrow);
  await userEvent.click(menu());
  await expect.element(drawer()).toBeVisible();
  await vi.waitFor(() => expect(drawer().element()).toContainElement(document.activeElement as HTMLElement));
  await resize(container, wide);
  await expect.element(drawer()).not.toBeInTheDocument();
  const skip = page.getByRole("link", { name: "Skip navigation" }).element() as HTMLAnchorElement;
  expect("#" + document.activeElement?.id).toBe(skip.hash);
  expect(onOpenedChange.mock.calls).toEqual([[true], [false]]);
});

test("a dialog opened over the drawer keeps focus when the rail returns", async () => {
  function Page() {
    const [asking, ask] = useState(false);
    return (
      <>
        <AppShell sidebar={<Button onClick={() => ask(true)}>New folder</Button>}>Readings</AppShell>
        <Modal title="New folder" opened={asking} onOpenedChange={ask}>
          <input aria-label="Name" data-autofocus />
        </Modal>
      </>
    );
  }
  const { container } = await render(<Page />);
  await resize(container, narrow);
  await userEvent.click(menu());
  await userEvent.click(page.getByRole("button", { name: "New folder" }));
  await expect.element(field("Name")).toHaveFocus();
  await resize(container, wide);
  await expect.element(drawer()).not.toBeInTheDocument();
  await expect.element(field("Name")).toHaveFocus();
});

test("a shell in a hidden panel keeps its layout and its open drawer", async () => {
  const { container } = await render(<AppShell sidebar={links}>Readings</AppShell>);
  await resize(container, narrow);
  await userEvent.click(menu());
  await expect.element(drawer()).toBeVisible();
  container.style.display = "none";
  await settle();
  await expect.element(drawer()).toBeVisible();
  container.style.display = "";
  await settle();
  await expect.element(drawer()).toBeVisible();
  await expect.element(menu()).toBeInTheDocument();
});
