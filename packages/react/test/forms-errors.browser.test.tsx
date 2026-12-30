import "../src/styles/styles.css";
import "../src/forms/styles.css";
import type { ReactElement } from "react";
import { expect, onTestFinished, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import { ErrorSummary } from "../src/forms/index.js";
import {
  Checkbox,
  CheckboxGroup,
  PinInput,
  Radio,
  RadioGroup,
  SegmentedControl,
  Switch,
  SwitchGroup,
  TextInput,
} from "../src/index.js";
import { render } from "./render.js";

// The spacer puts the field far below the first screen, as in a long form.
const show = (field: ReactElement) =>
  render(
    <>
      <ErrorSummary errors={[{ id: "field", message: "Correct this field" }]} />
      <div style={{ height: 2000 }} />
      {field}
      <div style={{ height: 2000 }} />
    </>,
  );
const follow = () => userEvent.click(page.getByRole("link", { name: "Correct this field" }));
const target = () => document.getElementById("field")!;
// WebKit scrolls to a focused text field after the event, so poll this.
const inView = (element: Element) => {
  const { top, bottom } = element.getBoundingClientRect();
  return top >= 0 && bottom <= window.innerHeight;
};

const groups: Record<string, { field: ReactElement; focused: string }> = {
  RadioGroup: {
    field: (
      <RadioGroup id="field" label="Habitat">
        <Radio value="shore" label="Shore" />
        <Radio value="marsh" label="Marsh" />
      </RadioGroup>
    ),
    focused: "shore",
  },
  "RadioGroup with a selection": {
    field: (
      <RadioGroup id="field" label="Habitat" defaultValue="marsh">
        <Radio value="shore" label="Shore" />
        <Radio value="marsh" label="Marsh" />
      </RadioGroup>
    ),
    focused: "marsh",
  },
  "RadioGroup of cards with a selection": {
    field: (
      <RadioGroup id="field" label="Habitat" defaultValue="marsh">
        <Radio.Card value="shore">Shore</Radio.Card>
        <Radio.Card value="marsh">Marsh</Radio.Card>
      </RadioGroup>
    ),
    focused: "Marsh",
  },
  "RadioGroup of cards without a selection": {
    field: (
      <RadioGroup id="field" label="Habitat">
        <Radio.Card value="shore" disabled>
          Shore
        </Radio.Card>
        <Radio.Card value="marsh">Marsh</Radio.Card>
      </RadioGroup>
    ),
    focused: "Marsh",
  },
  "CheckboxGroup with a disabled first option": {
    field: (
      <CheckboxGroup id="field" label="Species">
        <Checkbox value="heron" label="Heron" disabled />
        <Checkbox value="tern" label="Tern" />
      </CheckboxGroup>
    ),
    focused: "tern",
  },
  SwitchGroup: {
    field: (
      <SwitchGroup id="field" label="Alerts">
        <Switch value="tide" label="Tide" />
        <Switch value="wind" label="Wind" />
      </SwitchGroup>
    ),
    focused: "tide",
  },
  SegmentedControl: {
    field: <SegmentedControl id="field" aria-label="Units" data={["Metric", "Imperial"]} defaultValue="Imperial" />,
    focused: "Imperial",
  },
  PinInput: { field: <PinInput id="field" aria-label="Code" length={4} defaultValue="7" />, focused: "7" },
};
for (const [name, { field, focused }] of Object.entries(groups)) {
  test(`an error link moves focus into ${name} and keeps its label in view`, async () => {
    await show(field);
    await follow();
    const active = document.activeElement as HTMLInputElement;
    expect(target().contains(active)).toBe(true);
    // A card is a button, which has no value of its own.
    expect(active.value || active.textContent).toBe(focused);
    await expect.poll(() => inView(target())).toBe(true);
    expect(location.hash).toBe("");
  });
}

test("an error link focuses a single field directly", async () => {
  await show(<TextInput id="field" label="Station" />);
  await follow();
  expect(document.activeElement).toBe(target());
  await expect.poll(() => inView(target())).toBe(true);
});

test("an error link without a focusable field still scrolls to its target", async () => {
  onTestFinished(() => history.replaceState(null, "", location.pathname + location.search));
  await show(
    <RadioGroup id="field" label="Habitat">
      <Radio value="shore" label="Shore" disabled />
    </RadioGroup>,
  );
  await follow();
  await expect.poll(() => location.hash).toBe("#field");
  await expect.poll(() => inView(target())).toBe(true);
});
