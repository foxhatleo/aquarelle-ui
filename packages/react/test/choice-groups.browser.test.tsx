import type { ReactNode } from "react";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import { Checkbox, CheckboxGroup, Radio, RadioGroup, Switch, SwitchGroup } from "../src/index.js";
import { render } from "./render.js";

type Size = "xs" | "lg" | undefined;
interface Kind {
  group: (size: Size, children: ReactNode) => ReactNode;
  choice: (label: string, size?: "xl") => ReactNode;
  mark: string;
}
const kinds: Record<string, Kind> = {
  Checkbox: {
    group: (size, children) => (
      <CheckboxGroup label="Stations" {...(size && { size })}>
        {children}
      </CheckboxGroup>
    ),
    choice: (label, size) => <Checkbox label={label} value={label} {...(size && { size })} />,
    mark: "input",
  },
  Radio: {
    group: (size, children) => (
      <RadioGroup label="Stations" {...(size && { size })}>
        {children}
      </RadioGroup>
    ),
    choice: (label, size) => <Radio label={label} value={label} {...(size && { size })} />,
    mark: "input",
  },
  Switch: {
    group: (size, children) => (
      <SwitchGroup label="Stations" {...(size && { size })}>
        {children}
      </SwitchGroup>
    ),
    choice: (label, size) => <Switch label={label} value={label} {...(size && { size })} />,
    mark: ".aq-switch-track",
  },
};

for (const [name, { group, choice, mark }] of Object.entries(kinds)) {
  const look = (label: string) => {
    const words = page.getByText(label, { exact: true }).element();
    const box = words.closest(".aq-choice-row")!.querySelector(mark)!.getBoundingClientRect();
    return [box.height, getComputedStyle(words).fontSize];
  };
  test(`${name} takes the size of its group, and its own size wins`, async () => {
    const { rerender } = await render(
      <>
        {choice("Alone")}
        {group(undefined, choice("Pier"))}
      </>,
    );
    const usual = look("Alone");
    expect(usual[1]).toBe("14px");
    expect(look("Pier")).toEqual(usual);
    await rerender(
      <>
        {group("xs", choice("Pier"))}
        {group("lg", [<div key="1">{choice("Jetty")}</div>, <div key="2">{choice("Lock", "xl")}</div>])}
      </>,
    );
    const [small, large, own] = ["Pier", "Jetty", "Lock"].map(look);
    expect(small![0]).toBeLessThan(Number(usual[0]));
    expect(small![1]).toBe("12px");
    expect(large![0]).toBeGreaterThan(Number(usual[0]));
    expect(large![1]).toBe("18px");
    expect(own![0]).toBeGreaterThan(Number(large![0]));
    expect(own![1]).toBe("20px");
    // The group still knows which one is chosen.
    await userEvent.click(document.querySelector("input[value=Jetty]")!);
    expect(document.querySelector<HTMLInputElement>("input[value=Jetty]")!.checked).toBe(true);
  });
}
