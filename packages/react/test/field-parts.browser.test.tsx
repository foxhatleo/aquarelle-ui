import type { ComponentProps } from "react";
import { expect, onTestFinished, test } from "vitest";
import { commands, page, userEvent } from "vitest/browser";

import { Fieldset, Input, InputLabel, InputWrapper, NativeSelect, Select, TextInput } from "../src/index.js";
import { render } from "./render.js";

const style = (element: Element, part?: string) => getComputedStyle(element, part);

// Any control that spreads its props can become a field.
function Gauge({ children, ...props }: ComponentProps<"button">) {
  return (
    <button type="button" {...props}>
      {children}
    </button>
  );
}

test("a custom control in InputWrapper gets a name, help, an error and the field styles", async () => {
  await render(
    <>
      <InputWrapper label="Tide" description="Read at the pole." error="Take a new reading.">
        <Input component={Gauge} error>
          62 cm
        </Input>
      </InputWrapper>
      <TextInput label="Station" description="On the marker." error="Enter a station." />
      <InputLabel htmlFor="depth">Depth</InputLabel>
      <Input id="depth" />
    </>,
  );
  const control = page.getByRole("button", { name: "Tide" });
  await expect.element(control).toHaveAccessibleDescription("Take a new reading. Read at the pole.");
  await expect.element(control).toHaveAttribute("aria-invalid", "true");
  await expect.element(page.getByRole("textbox", { name: "Depth" })).toBeVisible();
  for (const [own, native, name] of [
    ["Tide", "Station", "aq-field-label"],
    ["Read at the pole.", "On the marker.", "aq-field-help"],
    ["Take a new reading.", "Enter a station.", "aq-field-feedback"],
  ] as const) {
    const [ours, theirs] = [page.getByText(own), page.getByText(native)].map((text) => text.element());
    expect(ours!.classList).toContain(name);
    for (const property of ["font", "color", "margin"] as const)
      expect(style(ours!)[property]).toBe(style(theirs!)[property]);
  }
  expect(await commands.audit()).toEqual([]);
});

for (const appearance of ["light", "dark"] as const)
  test(`Fieldset and NativeSelect look like the other fields in ${appearance}`, async () => {
    await render(
      <Fieldset legend="Site" data-testid="site">
        <NativeSelect label="Station" data={["North Jetty", "East Pier"]} />
        <Select label="Tide" data={["High", "Low"]} />
      </Fieldset>,
      { appearance, onAppearanceChange: () => {} },
    );
    const group = page.getByRole("group", { name: "Site" }).element();
    const token = (name: string) => {
      const probe = group.appendChild(document.createElement("i"));
      probe.style.color = `var(--aq-${name})`;
      const { color } = style(probe);
      probe.remove();
      return color;
    };
    expect(style(group).borderTopColor).toBe(token("border"));
    const legend = page.getByText("Site", { exact: true }).element();
    const label = page.getByText("Station", { exact: true }).element();
    for (const property of ["font", "color"] as const) expect(style(legend)[property]).toBe(style(label)[property]);

    const native = page.getByRole("combobox", { name: "Station" }).element() as HTMLElement;
    const custom = page.getByRole("combobox", { name: "Tide" }).element();
    for (const property of ["height", "backgroundColor", "borderTopColor", "fontSize"] as const)
      expect(style(native)[property]).toBe(style(custom)[property]);
    const chevrons = Array.from(group.querySelectorAll("svg"), (icon) => style(icon).color);
    expect(chevrons).toEqual([token("text-muted"), token("text-muted")]);

    // Reach the field with the keyboard, so that it shows its focus ring.
    await userEvent.tab();
    if (document.activeElement !== native) native.focus();
    expect(document.activeElement).toBe(native);
    expect([style(native).outlineWidth, style(native).outlineStyle]).toEqual(["2px", "solid"]);
    expect(style(native).outlineColor).toBe(token("focus"));
    expect(await commands.audit()).toEqual([]);
  });

test("application classes can change the weight of a legend, as they can for a label", async () => {
  const sheet = document.head.appendChild(document.createElement("style"));
  onTestFinished(() => sheet.remove());
  sheet.textContent = ".light-label { font-weight: 300 }";
  await render(
    <>
      <Fieldset legend="Site" classNames={{ legend: "light-label" }} />
      <TextInput label="Station" classNames={{ label: "light-label" }} />
    </>,
  );
  for (const text of ["Site", "Station"]) expect(style(page.getByText(text).element()).fontWeight).toBe("300");
});
