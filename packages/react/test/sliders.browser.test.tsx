import { expect, test } from "vitest";

import { Fieldset, Progress, RangeSlider, Slider } from "../src/index.js";
import { one, schemes, token } from "./contrast.js";
import { render } from "./render.js";

const track = (id: string) => one(id).querySelector(".aq-slider-track")!;
const rest = (id: string) => getComputedStyle(track(id), "::before").backgroundColor;
const filled = (id: string) => getComputedStyle(track(id).querySelector("[class*=bar]")!).backgroundColor;

for (const appearance of schemes) {
  test(`${appearance} sliders share the quiet track of a progress bar`, async () => {
    await render(
      <>
        <Slider defaultValue={40} thumbLabel="Depth" data-testid="slider" />
        <Slider defaultValue={40} thumbLabel="Depth" inverted data-testid="inverted" />
        <RangeSlider thumbFromLabel="From" thumbToLabel="To" data-testid="range" />
        <Progress value={40} data-testid="progress" />
        <Slider defaultValue={40} disabled thumbLabel="Depth" data-testid="off" />
        <Fieldset disabled>
          <Slider defaultValue={40} thumbLabel="Depth" data-testid="locked" />
        </Fieldset>
      </>,
      { appearance },
    );
    const quiet = getComputedStyle(one("progress")).backgroundColor;
    expect(quiet).toBe(token("--aq-border"));
    for (const id of ["slider", "range", "off", "locked"]) expect.soft(rest(id), id).toBe(quiet);
    for (const id of ["slider", "range"]) expect.soft(filled(id), id).toBe(token("--aq-accent-fill"));
    for (const id of ["off", "locked"]) expect.soft(filled(id), id).toBe(token("--aq-text-disabled"));
    // An inverted slider fills the part after the thumb.
    expect([rest("inverted"), filled("inverted")]).toEqual([token("--aq-accent-fill"), quiet]);
  });

  test(`${appearance} slider marks stand out on the unfilled track`, async () => {
    const marks = [{ value: 10 }, { value: 60 }];
    await render(
      <>
        <Slider defaultValue={20} marks={marks} thumbLabel="Depth" data-testid="slider" />
        <RangeSlider defaultValue={[5, 40]} marks={marks} thumbFromLabel="From" thumbToLabel="To" data-testid="range" />
        <Slider defaultValue={20} marks={marks} disabled thumbLabel="Depth" data-testid="off" />
        <Fieldset disabled>
          <Slider defaultValue={20} marks={marks} thumbLabel="Depth" data-testid="locked" />
        </Fieldset>
      </>,
      { appearance },
    );
    const edges = (id: string) =>
      Array.from(one(id).querySelectorAll(".aq-slider-mark"), (mark) => getComputedStyle(mark).borderTopColor);
    for (const id of ["slider", "range"])
      expect.soft(edges(id), id).toEqual([token("--aq-accent-fill"), token("--aq-border-control")]);
    for (const id of ["off", "locked"]) expect.soft(edges(id)[1], id).toBe(token("--aq-text-disabled"));
  });
}
