import type { ReactNode } from "react";
import { expect, test } from "vitest";
import { commands, page, userEvent } from "vitest/browser";

import { ColorInput, Combobox, MultiSelect, Select, useCombobox } from "../src/index.js";
import { all, blend, schemes, token } from "./contrast.js";
import { render } from "./render.js";

const search = { data: ["North Jetty"], searchable: true, nothingFoundMessage: "No matching station" };
function Picker() {
  const combobox = useCombobox({ defaultOpened: true });
  return (
    <Combobox store={combobox}>
      <Combobox.Target>
        <input aria-label="Station" />
      </Combobox.Target>
      <Combobox.Dropdown>
        <Combobox.Options aria-label="Stations">
          <Combobox.Empty>No matching station</Combobox.Empty>
        </Combobox.Options>
      </Combobox.Dropdown>
    </Combobox>
  );
}
const pickers: Record<string, ReactNode> = {
  Select: <Select label="Station" {...search} />,
  MultiSelect: <MultiSelect label="Station" {...search} />,
  Combobox: <Picker />,
};

for (const [name, picker] of Object.entries(pickers))
  test(`an empty result is an option of the list in ${name} that cannot be chosen`, async () => {
    await render(picker);
    if (name !== "Combobox") await userEvent.fill(page.getByRole("combobox"), "Unknown");
    const result = page.getByRole("option", { name: "No matching station" });
    await expect.element(result).toBeVisible();
    await expect.element(result).toHaveAttribute("aria-disabled", "true");
    await expect.element(result).toHaveAttribute("aria-selected", "false");
    expect(await commands.audit()).toEqual([]);
    await userEvent.click(result, { force: true });
    if (name === "Select") await expect.element(page.getByRole("combobox")).toHaveValue("Unknown");
  });

test("the sliders of an open color picker say what they change, also in another language", async () => {
  const picker = <ColorInput label="Map marker" format="hexa" defaultDropdownOpened />;
  const { rerender } = await render(picker);
  const names = () =>
    page
      .getByRole("slider")
      .elements()
      .map((slider) => slider.getAttribute("aria-label"));
  await expect.poll(names).toEqual(["Saturation and brightness", "Hue", "Opacity"]);
  expect(await commands.audit()).toEqual([]);
  await rerender(picker, { labels: { saturation: "Sättigung und Helligkeit", hue: "Farbton", alpha: "Deckkraft" } });
  expect(names()).toEqual(["Sättigung und Helligkeit", "Farbton", "Deckkraft"]);
});

for (const appearance of schemes)
  test(`${appearance} color fields show a swatch, and an empty one is not white`, async () => {
    await render(
      <>
        <ColorInput label="Empty" placeholder="Choose a color" />
        <ColorInput label="White" defaultValue="#ffffff" />
      </>,
      { appearance },
    );
    const [empty, white] = all(".aq-color-preview");
    const layers = (swatch: Element) =>
      Array.from(swatch.children).filter((layer) => getComputedStyle(layer).display !== "none").length;
    expect([layers(empty!), layers(white!)]).toEqual([0, 4]);
    for (const swatch of [empty!, white!] as HTMLElement[]) {
      expect(swatch.getBoundingClientRect().width).toBe(18);
      await expect.element(swatch).toBeVisible();
    }
    const { borderTopColor, borderTopWidth, backgroundImage } = getComputedStyle(empty!);
    expect([borderTopColor, borderTopWidth]).toEqual([token("--aq-border-control"), "1px"]);
    expect(backgroundImage).toContain("linear-gradient");
    expect(getComputedStyle(white!).backgroundImage).toBe("none");
    // The swatch follows what is typed.
    await userEvent.fill(page.getByLabelText("Empty"), "#336699");
    expect(layers(empty!)).toBe(4);
    expect(blend(getComputedStyle(empty!.children[2]!).backgroundColor)).toEqual([51, 102, 153]);
  });
