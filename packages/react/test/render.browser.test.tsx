import { expect, onTestFinished, test, vi } from "vitest";

import { Modal } from "../src/index.js";
import { render } from "./render.js";

test("a dialog that starts open has taken focus once it is rendered, however late its timer runs", async () => {
  const later = window.setTimeout.bind(window);
  const late = vi.spyOn(window, "setTimeout");
  onTestFinished(() => late.mockRestore());
  late.mockImplementation(((run: () => void, ms = 0) => later(run, ms + 60)) as typeof setTimeout);
  await render(
    <Modal title="Edit station" defaultOpened>
      <button data-autofocus>Save</button>
    </Modal>,
  );
  expect(document.activeElement?.textContent).toBe("Save");
});
