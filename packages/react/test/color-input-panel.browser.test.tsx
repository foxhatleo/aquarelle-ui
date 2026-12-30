import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import { ColorInput, Select, type ColorInputProps } from "../src/index.js";
import { render } from "./render.js";

const panel = (part: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(part)).find((element) => element.checkVisibility());
/** The space between a field and what it opened below. */
async function gap(name: string, part: string) {
  await expect.poll(() => panel(part)).toBeTruthy();
  const field = page.getByRole("textbox", { name }).or(page.getByRole("combobox", { name })).element();
  const space = () => panel(part)!.getBoundingClientRect().top - field.getBoundingClientRect().bottom;
  await expect.poll(space).toBeGreaterThan(0);
  return Math.round(space());
}

for (const [kind, props] of Object.entries({
  "on its own": {},
  "with a listener": { onDropdownChange: () => {} },
  "with other popover props": { popoverProps: { width: 240 } },
} satisfies Record<string, ColorInputProps>))
  test(`the picker keeps clear of the focus ring ${kind}`, async () => {
    await render(<ColorInput label="Marker" {...props} />);
    await userEvent.click(page.getByRole("textbox", { name: "Marker" }));
    expect(await gap("Marker", ".mantine-ColorInput-dropdown")).toBe(8);
  });

test("the picker opens as far from its field as other lists do", async () => {
  await render(<Select label="Station" data={["North Jetty"]} />);
  await userEvent.click(page.getByRole("combobox", { name: "Station" }));
  expect(await gap("Station", ".mantine-Select-dropdown")).toBe(8);
});

test("an application can choose another distance", async () => {
  await render(<ColorInput label="Marker" popoverProps={{ offset: 20 }} />);
  await userEvent.click(page.getByRole("textbox", { name: "Marker" }));
  expect(await gap("Marker", ".mantine-ColorInput-dropdown")).toBe(20);
});
