import { expect, test } from "vitest";
import { page } from "vitest/browser";

import { Checkbox, Radio, RadioGroup, Switch, TextInput } from "../src/index.js";
import { one } from "./contrast.js";
import { render } from "./render.js";

const size = (text: string) => getComputedStyle(page.getByText(text, { exact: true }).element()).fontSize;

test("labels, values, choices and hints of a form share one text size", async () => {
  await render(
    <>
      <TextInput label="Station" description="On the marker." error="Enter a station." data-testid="value" />
      <RadioGroup label="Who can edit?" description="Pick one.">
        <Radio value="team" label="Survey team" description="Everyone on site." />
      </RadioGroup>
      <Checkbox label="Notify reviewers" error="Tick this." />
      <Switch label="Share photos" />
    </>,
  );
  expect(getComputedStyle(one("value")).fontSize).toBe("14px");
  for (const text of ["Station", "On the marker.", "Enter a station.", "Who can edit?", "Pick one.", "Survey team"])
    expect.soft(size(text), text).toBe("14px");
  for (const text of ["Everyone on site.", "Notify reviewers", "Tick this.", "Share photos"])
    expect.soft(size(text), text).toBe("14px");
});

test("a mark stays centred on the first line of its label", async () => {
  await render(
    <>
      <Checkbox label="Notify reviewers" data-testid="mark" />
      <Checkbox label="Share the photos" size="lg" data-testid="large" />
    </>,
  );
  for (const [id, text] of [
    ["mark", "Notify reviewers"],
    ["large", "Share the photos"],
  ] as const) {
    const [mark, words] = [one(id), page.getByText(text).element()].map((element) => element.getBoundingClientRect());
    // An even mark in an odd line stands on a whole pixel, half of one below the middle.
    expect(Math.abs(words!.top + words!.height / 2 - mark!.top - mark!.height / 2)).toBeLessThanOrEqual(0.5);
  }
  // Larger choices keep the text of their own size.
  expect(size("Share the photos")).toBe("18px");
});

test("a mark in a card is as large as one in the open", async () => {
  await render(
    <>
      <Checkbox aria-label="Open box" data-testid="box" />
      <Checkbox.Card aria-label="Box card">
        <Checkbox.Indicator data-testid="box-card" />
      </Checkbox.Card>
      <Radio aria-label="Open radio" data-testid="radio" />
      <Radio.Card aria-label="Radio card">
        <Radio.Indicator data-testid="radio-card" />
      </Radio.Card>
    </>,
  );
  for (const id of ["box", "box-card", "radio", "radio-card"])
    expect.soft(one(id).getBoundingClientRect().height, id).toBe(18);
});
