import { expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { Alert, Modal, Tooltip } from "../src/index.js";
import { render } from "./render.js";

test("a dialog preset keeps its trigger, local state and callback", async () => {
  const Wide = Modal.withProps({ size: "xl", title: "Station details" });
  const change = vi.fn();
  await render(
    <Wide
      defaultOpened={false}
      onOpenedChange={change}
      renderTrigger={(props) => <button {...props}>Show details</button>}
    >
      Harbour station
    </Wide>,
  );
  await userEvent.click(page.getByRole("button", { name: "Show details" }));
  await expect.element(page.getByRole("dialog", { name: "Station details" })).toBeVisible();
  expect(change.mock.calls).toEqual([[true]]);
  expect(Wide.displayName).toBe("WithProps(@mantine/core/Modal)");
});

test("an alert preset owns its visibility without leaking props to the page", async () => {
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  onTestFinished(() => error.mockRestore());
  const Warning = Alert.withProps({ title: "Low battery", color: "warning" });
  await render(
    <>
      <Warning defaultVisible={false}>Hidden</Warning>
      <Warning defaultVisible withCloseButton closeButtonLabel="Dismiss">
        Shown
      </Warning>
    </>,
  );
  await expect.element(page.getByText("Shown")).toBeVisible();
  expect(page.getByText("Hidden").query()).toBeNull();
  await userEvent.click(page.getByRole("button", { name: "Dismiss" }));
  expect(page.getByText("Shown").query()).toBeNull();
  expect(error).not.toHaveBeenCalled();
});

test("a tooltip preset reports its open state", async () => {
  const change = vi.fn();
  const Hint = Tooltip.withProps({ multiline: true });
  await render(
    <Hint label="Reads every hour" onOpenedChange={change}>
      <button>Interval</button>
    </Hint>,
  );
  await userEvent.hover(page.getByRole("button", { name: "Interval" }));
  await expect.element(page.getByRole("tooltip")).toHaveTextContent("Reads every hour");
  expect(change.mock.calls).toEqual([[true]]);
});
