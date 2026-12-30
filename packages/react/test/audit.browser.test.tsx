import { expect, test } from "vitest";
import { commands } from "vitest/browser";

import { render } from "./render.js";

const loaded = (scope: Window) => (scope as { axe?: unknown }).axe;

test("the audit reports a control without a name and a name without a role", async () => {
  const { rerender } = await render(
    <main>
      {/* oxlint-disable-next-line jsx-a11y/control-has-associated-label -- The audit must find this. */}
      <button />
      <span aria-label="Tide">High</span>
    </main>,
  );
  const failures = await commands.audit();
  expect(failures.map((failure) => failure.split(" ")[0])).toEqual(["button-name", "aria-prohibited-attr"]);
  await rerender(<main>High tide</main>);
  expect(await commands.audit()).toEqual([]);
});

test("another audit uses the copy of axe that is already there", async () => {
  await render(<main>High tide</main>);
  await commands.audit();
  const first = loaded(window);
  await commands.audit();
  expect(loaded(window)).toBe(first);
  // Every copy in the page around the test would answer the audits of all later files.
  expect(loaded(window.parent)).toBeUndefined();
});
