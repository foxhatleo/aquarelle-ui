import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import { Fieldset, NumberInput, RangeSlider, Slider } from "../src/index.js";
import { all, contrast, one, schemes, token } from "./contrast.js";
import { applyMedia } from "./media.js";
import { render } from "./render.js";

const box = (element: Element) => element.getBoundingClientRect();
const inside = (id: string, selector: string) => one(id).querySelector(selector)!;
const middle = (element: Element) => {
  const { left, top, width, height } = box(element);
  return { x: left + width / 2, y: top + height / 2 };
};
/** What a pointer meets beside the middle of an element. */
const near = (element: Element, dx: number, dy: number) =>
  document.elementFromPoint(middle(element).x + dx, middle(element).y + dy);
const scale = [
  { value: 0, label: "0 centimeters" },
  { value: 25, label: "25%" },
  { value: 50, label: "50%" },
  { value: 100, label: "100 centimeters" },
];

for (const appearance of schemes)
  test(`${appearance} sliders show how far they are filled, and where they end`, async () => {
    await render(
      <>
        <Slider defaultValue={40} thumbLabel="Depth" data-testid="slider" />
        <RangeSlider thumbFromLabel="From" thumbToLabel="To" data-testid="range" />
        <Slider defaultValue={40} inverted thumbLabel="Depth" data-testid="inverted" />
        <Slider defaultValue={40} disabled thumbLabel="Depth" data-testid="off" />
        <Fieldset disabled>
          <Slider defaultValue={40} thumbLabel="Depth" data-testid="locked" />
        </Fieldset>
      </>,
      { appearance },
    );
    const edge = (id: string) => getComputedStyle(inside(id, ".aq-slider-track"), "::before").boxShadow;
    const [quiet, fill, line] = [token("--aq-border"), token("--aq-accent-fill"), token("--aq-border-control")];
    expect(contrast(quiet, fill)).toBeGreaterThanOrEqual(4);
    expect(contrast(line, token("--aq-bg"))).toBeGreaterThanOrEqual(3);
    for (const id of ["slider", "range", "off", "locked"])
      expect.soft(edge(id), id).toBe(`${line} 0px 0px 0px 1px inset`);
    // The part after the thumb carries the fill here, so the part before it needs the line.
    expect(edge("inverted")).toBe("none");
    expect(getComputedStyle(inside("inverted", "[class*=bar]")).boxShadow).toBe(`${line} 0px 0px 0px 1px inset`);
    const thumb = getComputedStyle(inside("slider", ".aq-slider-thumb"));
    expect([thumb.backgroundColor, thumb.borderTopColor]).toEqual([token("--aq-surface-raised"), fill]);
  });

for (const orientation of ["horizontal", "vertical"] as const)
  test(`a thumb of a ${orientation} slider is easy to grab`, async () => {
    await render(
      <div style={{ padding: 60, lineHeight: "24px" }}>
        <Slider defaultValue={40} orientation={orientation} thumbLabel="Depth" data-testid="slider" />
        <br />
        <Slider size="xl" orientation={orientation} thumbLabel="Tide" data-testid="large" />
      </div>,
    );
    const thumb = page.getByRole("slider", { name: "Depth" }).element();
    const size = (id: string) => box(inside(id, ".aq-slider-thumb")).width;
    expect([size("slider"), size("large")]).toEqual([20, 24]);
    const around = (distance: number) =>
      [
        [distance, 0],
        [-distance, 0],
        [0, distance],
        [0, -distance],
      ].map(([dx, dy]) => near(thumb, dx!, dy!));
    expect(around(11)).toEqual(Array(4).fill(thumb));
    expect(around(14)).not.toContain(thumb);
    // The track answers just as far to its sides.
    const [dx, dy] = orientation === "vertical" ? [11, 50] : [50, 11];
    const rail = near(thumb, dx, dy)!;
    expect(rail.contains(thumb)).toBe(true);
    expect(rail).not.toBe(one("slider"));
    applyMedia(/pointer: coarse/, "");
    expect(size("slider")).toBe(20);
    expect(around(21)).toEqual(Array(4).fill(thumb));
    expect(near(thumb, dx === 11 ? 21 : dx, dy === 11 ? 21 : dy)).toBe(rail);
  });

for (const direction of ["ltr", "rtl"] as const) {
  test(`labels of marks stay inside the slider and above the next section in ${direction}`, async () => {
    const { rerender } = await render(
      <div style={{ inlineSize: 288, overflow: "auto" }} data-testid="frame">
        <Slider defaultValue={40} thumbLabel="Depth" marks={scale} data-testid="slider" />
        <h2>Schedule</h2>
      </div>,
      { direction },
    );
    const slider = box(one("slider"));
    const labels = all(".aq-slider-mark-label");
    const marks = all(".aq-slider-mark");
    expect(one("frame").scrollWidth).toBe(one("frame").clientWidth);
    for (const label of labels) {
      expect(box(label).left).toBeGreaterThanOrEqual(slider.left - 0.5);
      expect(box(label).right).toBeLessThanOrEqual(slider.right + 0.5);
      expect(box(label).bottom).toBeLessThanOrEqual(box(page.getByRole("heading").element()).top);
      expect(getComputedStyle(label).color).toBe(token("--aq-text-muted"));
    }
    // The first and the last label start and end with the track. The others are centered below their mark.
    const start = direction === "ltr" ? "left" : "right";
    const end = direction === "ltr" ? "right" : "left";
    expect(box(labels[0]!)[start]).toBeCloseTo(slider[start], 0);
    expect(box(labels[3]!)[end]).toBeCloseTo(slider[end], 0);
    for (const i of [1, 2]) expect(middle(labels[i]!).x).toBeCloseTo(middle(marks[i]!).x, 0);
    // A label that fits below the end of the track needs no shift.
    await rerender(<Slider thumbLabel="Depth" marks={[{ value: 0, label: "0" }]} />, { direction });
    expect(middle(all(".aq-slider-mark-label")[0]!).x).toBeCloseTo(middle(all(".aq-slider-mark")[0]!).x, 0);
  });

  test(`a label near an end moves only as far as it has to in ${direction}`, async () => {
    const values = [1, 5, 12, 50, 88, 95, 99];
    await render(
      <div style={{ inlineSize: 288, overflow: "auto" }} data-testid="frame">
        {values.map((value) => (
          <Slider
            key={value}
            thumbLabel="Depth"
            marks={[{ value, label: "Low water level" }]}
            data-testid={`at-${value}`}
          />
        ))}
      </div>,
      { direction },
    );
    expect(one("frame").scrollWidth).toBe(288);
    for (const value of values) {
      const slider = box(one(`at-${value}`));
      const label = inside(`at-${value}`, ".aq-slider-mark-label");
      const half = box(label).width / 2;
      const mark = middle(inside(`at-${value}`, ".aq-slider-mark")).x;
      const wanted = Math.min(Math.max(mark, slider.left + half), slider.right - half);
      expect.soft(middle(label).x, `${value}`).toBeCloseTo(wanted, 0);
      expect.soft(mark).toBeCloseTo(slider.left + 8 + ((direction === "ltr" ? value : 100 - value) / 100) * 272, 0);
    }
  });

  test(`a sign stays before its number in ${direction}`, async () => {
    await render(
      <>
        <NumberInput label="Depth" defaultValue={-12.5} />
        <Slider
          min={-50}
          defaultValue={-20}
          labelAlwaysOn
          label={(value) => `${value}%`}
          marks={[{ value: 0, label: "-5%" }]}
          thumbLabel="Change"
        />
      </>,
      { direction },
    );
    for (const selector of [".aq-slider-value", ".aq-slider-mark-label"]) {
      const text = all(selector)[0]!.firstChild!;
      const left = (index: number) => {
        const range = document.createRange();
        range.setStart(text, index);
        range.setEnd(text, index + 1);
        return range.getBoundingClientRect().left;
      };
      expect.soft(left(0), selector).toBeLessThan(left(1));
      expect.soft(left(1), selector).toBeLessThan(left(text.textContent!.length - 1));
    }
    const field = getComputedStyle(page.getByLabelText("Depth").element());
    expect(field.unicodeBidi).toBe("plaintext");
    expect(field.textAlign).toBe(direction === "ltr" ? "left" : "right");
  });
}

test("a vertical slider keeps its labels beside the marks", async () => {
  await render(
    <Slider orientation="vertical" thumbLabel="Depth" marks={scale} data-testid="slider" style={{ margin: 40 }} />,
  );
  const labels = all(".aq-slider-mark-label");
  const marks = all(".aq-slider-mark");
  expect(getComputedStyle(one("slider")).marginBottom).toBe("40px");
  for (const [i, label] of labels.entries()) {
    expect(box(label).left).toBeGreaterThan(box(marks[i]!).right);
    expect(middle(label).y).toBeCloseTo(middle(marks[i]!).y, 0);
  }
  await userEvent.click(page.getByRole("slider"));
});
