import { useState } from "react";
import { expect, test } from "vitest";
import { page, userEvent, type Locator } from "vitest/browser";

import { ConfirmDialog } from "../src/feedback/index.js";
import { Drawer, Modal, Select, type ModalProps } from "../src/index.js";
import { render } from "./render.js";

const button = (name: string) => page.getByRole("button", { name, exact: true });
const press = (name: string) => userEvent.click(button(name));
/** What a pointer would hit at the center of an element. */
function hit(locator: Locator) {
  const node = locator.element();
  const box = node.getBoundingClientRect();
  const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
  return top && (node.contains(top) || top.contains(node)) && !top.matches("[class*=overlay]")
    ? "target"
    : top?.className;
}
async function expectOnTop(name: string) {
  await expect.element(button(name)).toBeVisible();
  await expect.poll(() => hit(button(name))).toBe("target");
}

// The confirmation comes first in the markup, so the order of the portals would put it below its opener.
function Page({ kind, ...props }: { kind: "modal" | "drawer" } & Pick<ModalProps, "zIndex">) {
  const [form, setForm] = useState(false);
  const [asking, ask] = useState(false);
  const Panel = kind === "modal" ? Modal : Drawer;
  return (
    <>
      <ConfirmDialog opened={asking} onOpenedChange={ask} title="Remove?" confirmLabel="Remove" onConfirm={() => {}}>
        Its readings stay in the archive.
      </ConfirmDialog>
      <Panel title="Edit station" opened={form} onOpenedChange={setForm} {...props}>
        <button onClick={() => ask(true)}>Remove station</button>
      </Panel>
      <button onClick={() => setForm(true)}>Edit</button>
    </>
  );
}
for (const kind of ["modal", "drawer"] as const)
  for (const zIndex of [undefined, 500, "500"])
    test(`a confirmation covers the ${kind} that opened it with zIndex ${typeof zIndex} ${zIndex}`, async () => {
      await render(<Page kind={kind} {...(zIndex ? { zIndex } : {})} />);
      await press("Edit");
      await press("Remove station");
      await expectOnTop("Cancel");
      await press("Cancel");
      await expectOnTop("Remove station");
    });

test("a confirmation covers its opener when a theme lifts every dialog", async () => {
  const extendTheme = { components: { Modal: { defaultProps: { zIndex: 1000 } } } };
  await render(<Page kind="modal" />, { extendTheme });
  await press("Edit");
  await press("Remove station");
  await expectOnTop("Cancel");
});

test("the later of two dialogs with the same zIndex is on top, whichever comes first", async () => {
  function Pair() {
    const [asking, ask] = useState(false);
    return (
      <>
        <Modal title="Remove?" opened={asking} onOpenedChange={ask} zIndex={500}>
          <button>Keep</button>
        </Modal>
        <Modal title="Edit station" defaultOpened zIndex={500}>
          <button onClick={() => ask(true)}>Remove station</button>
        </Modal>
      </>
    );
  }
  await render(<Pair />);
  await press("Remove station");
  await expectOnTop("Keep");
});

test("a dialog on its own keeps the zIndex it asks for", async () => {
  await render(
    <>
      <Modal title="Low" defaultOpened zIndex={100} data-testid="low" />
      <Modal title="Variable" defaultOpened zIndex="var(--dialog)" data-testid="variable" />
    </>,
  );
  const index = (id: string) => (page.getByTestId(id).element() as HTMLElement).style.getPropertyValue("--mb-z-index");
  expect([index("low"), index("variable")]).toEqual(["100", "var(--dialog)"]);
});

for (const [kind, Panel] of [
  ["modal", Modal],
  ["drawer", Drawer],
] as const)
  test(`a confirmation covers a ${kind} stack that was two levels deep`, async () => {
    function Stack() {
      const [asking, ask] = useState(false);
      return (
        <>
          <ConfirmDialog
            opened={asking}
            onOpenedChange={ask}
            title="Remove?"
            confirmLabel="Remove"
            onConfirm={() => {}}
          >
            Its readings stay in the archive.
          </ConfirmDialog>
          <Panel.Stack>
            <Panel stackId="one" title="One" renderTrigger={(trigger) => <button {...trigger}>Open one</button>}>
              <button onClick={() => ask(true)}>Remove station</button>
              <Panel stackId="two" title="Two" renderTrigger={(trigger) => <button {...trigger}>Open two</button>}>
                <button>Second level</button>
              </Panel>
            </Panel>
          </Panel.Stack>
        </>
      );
    }
    await render(<Stack />);
    await press("Open one");
    await press("Open two");
    await expectOnTop("Second level");
    await userEvent.keyboard("{Escape}");
    await expectOnTop("Remove station");
    await press("Remove station");
    await expectOnTop("Cancel");
    await userEvent.keyboard("{Escape}");
    await expectOnTop("Remove station");
  });

test("dialogs that start open together stack from the outside in", async () => {
  await render(
    <Modal title="Outer" defaultOpened>
      <Modal title="Middle" defaultOpened zIndex={400}>
        <Modal title="Inner" defaultOpened>
          <button>Innermost</button>
        </Modal>
      </Modal>
    </Modal>,
  );
  await expectOnTop("Innermost");
});

test("a list opened inside a nested dialog stays above it", async () => {
  await render(
    <Modal title="Outer" defaultOpened>
      <Modal title="Inner" defaultOpened>
        <Select label="Region" data={["North"]} />
      </Modal>
    </Modal>,
  );
  await userEvent.click(page.getByRole("combobox", { name: "Region" }));
  const option = page.getByRole("option", { name: "North" });
  await expect.element(option).toBeVisible();
  await expect.poll(() => hit(option)).toBe("target");
});
