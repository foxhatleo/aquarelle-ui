import { expect, onTestFinished, test } from "vitest";
import { commands, server } from "vitest/browser";

import {
  Drawer,
  Modal,
  ModalBody,
  ModalContent,
  ModalHeader,
  ModalOverlay,
  ModalRoot,
  ModalTitle,
} from "../src/index.js";
import { render } from "./render.js";

const long = Array.from({ length: 60 }, (_, i) => <p key={i}>Reading {i + 1}</p>);
const dialogs = {
  Modal: (
    <Modal defaultOpened title="Review import">
      {long}
    </Modal>
  ),
  "Modal in full screen": (
    <Modal defaultOpened fullScreen title="Review import">
      {long}
    </Modal>
  ),
  "Modal in parts": (
    <ModalRoot defaultOpened>
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>
          <ModalTitle>Review import</ModalTitle>
        </ModalHeader>
        <ModalBody>{long}</ModalBody>
      </ModalContent>
    </ModalRoot>
  ),
  Drawer: (
    <Drawer defaultOpened title="Review import">
      {long}
    </Drawer>
  ),
};
for (const [name, dialog] of Object.entries(dialogs))
  test(`${name} prints whole after the page behind it`, async () => {
    // Mantine keeps one node for all portals. Without the one of an earlier test, it comes after the page as usual.
    document.querySelector("[data-mantine-shared-portal-node]")?.remove();
    const { container } = await render(
      <main>
        {long}
        {dialog}
      </main>,
    );
    const panel = document.querySelector<HTMLElement>("[role=dialog]")!;
    const overlay = document.querySelector("[class*='-overlay']")!;
    const box = () => JSON.stringify([panel.getBoundingClientRect(), panel.scrollHeight, document.body.scrollWidth]);
    await expect.poll(() => panel.contains(document.activeElement)).toBe(true);
    const before = box();
    const focused = document.activeElement;
    expect(overlay.checkVisibility()).toBe(true);
    onTestFinished(() => commands.media("screen"));
    await commands.media("print");
    expect(overlay.checkVisibility()).toBe(false);
    expect(getComputedStyle(document.body).overflowY).toBe("visible");
    expect(panel.getBoundingClientRect().top).toBeGreaterThanOrEqual(container.getBoundingClientRect().bottom);
    expect(panel.scrollHeight).toBeLessThanOrEqual(panel.clientHeight);
    // The page grows with the dialog, so every part of it gets paper.
    expect(document.documentElement.scrollHeight).toBeGreaterThanOrEqual(
      Math.floor(panel.getBoundingClientRect().bottom + window.scrollY),
    );
    await commands.media("screen");
    expect(box()).toBe(before);
    // Emulating print in Firefox sometimes drops focus, also without any print styles.
    if (server.browser !== "firefox") expect(document.activeElement).toBe(focused);
  });

test("a closed dialog that stays mounted does not print", async () => {
  await render(
    <Modal keepMounted title="Review import">
      Two rows
    </Modal>,
  );
  const panel = document.querySelector("[role=dialog]")!;
  expect(panel.checkVisibility()).toBe(false);
  onTestFinished(() => commands.media("screen"));
  await commands.media("print");
  expect(panel.checkVisibility()).toBe(false);
});
