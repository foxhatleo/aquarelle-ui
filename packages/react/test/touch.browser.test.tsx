import "../src/styles/styles.css";
import "../src/chat/styles.css";
import { foundationVariables } from "@aquarelle-ui/tokens";
import { expect, onTestFinished, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import { Composer, Transcript } from "../src/chat/index.js";
import {
  Alert,
  Button,
  Checkbox,
  ColorInput,
  MultiSelect,
  NumberInput,
  Radio,
  Rating,
  SegmentedControl,
  Select,
  Stack,
  Switch,
  Textarea,
  TextInput,
} from "../src/index.js";
import { one } from "./contrast.js";
import { applyMedia } from "./media.js";
import { render } from "./render.js";

// The whole catalog is measured on an emulated phone in tests/browser/touch.spec.ts. These need every engine.
const touch = () => applyMedia(/pointer: coarse/, "");
const declarations = Object.entries(foundationVariables)
  .map(([name, value]) => `${name}: ${value};`)
  .join(" ");
const box = (element: Element) => element.getBoundingClientRect();
const hit = (element: Element, dx: number, dy: number) => {
  const { left, top, width, height } = box(element);
  return document.elementFromPoint(left + width / 2 + dx, top + height / 2 + dy);
};

test("small marks and crosses answer taps around them without moving anything", async () => {
  await render(
    <div style={{ padding: 40 }}>
      <Checkbox aria-label="Select North Jetty" data-testid="box" />
      <br />
      <br />
      <Radio aria-label="North Jetty" data-testid="radio" />
      <br />
      <Alert title="Check the station" withCloseButton>
        Enter a reference.
      </Alert>
    </div>,
  );
  const close = page.getByRole("button", { name: "Dismiss" }).element();
  const marks = [one("box"), one("radio"), close];
  const before = marks.map((mark) => JSON.stringify(box(mark)));
  for (const mark of marks) expect(hit(mark, 0, 21)).not.toBe(mark);
  touch();
  expect(marks.map((mark) => JSON.stringify(box(mark)))).toEqual(before);
  for (const mark of marks) {
    // The cross is 18px from the edge of the alert, which cuts off what leaves it, so its area starts 4px earlier.
    const shift = mark === close ? -4 : 0;
    for (const [dx, dy] of [
      [0, 21],
      [0, -21],
      [21 + shift, 0],
      [-21 + shift, 0],
    ] as const)
      expect(mark.contains(hit(mark, dx, dy))).toBe(true);
  }
});

test("stacked choices share their space evenly and keep their text beside the mark", async () => {
  await render(
    <Stack gap="xs">
      <Checkbox label="Tide" description="Every day." />
      <Checkbox label="Wind" />
      <Switch label="Photos" />
      <Switch label="Sound" />
    </Stack>,
  );
  touch();
  const [tide, wind] = ["Tide", "Wind"].map((text) => page.getByText(text, { exact: true }).element());
  for (const label of [tide!, wind!]) expect(box(label).height).toBe(44);
  const mark = box(page.getByRole("checkbox", { name: "Wind" }).element());
  expect(Math.abs(mark.top + mark.height / 2 - box(wind!).top - 22)).toBeLessThanOrEqual(0.5);
  // The description stays close to its label.
  expect(box(page.getByText("Every day.").element()).top - box(tide!).bottom).toBeLessThanOrEqual(0);
  const rows = page.getByRole("switch").elements().map(box);
  for (const { height } of rows) expect(height).toBe(44);
  expect(rows[1]!.top).toBeGreaterThanOrEqual(rows[0]!.bottom);
});

for (const direction of ["ltr", "rtl"] as const)
  test(`options above each other share no space in ${direction}`, async () => {
    await render(
      <>
        <SegmentedControl orientation="vertical" data={["Map", "List", "Log"]} data-testid="column" />
        <SegmentedControl data={["Map", "List", "Log"]} style={{ inlineSize: 110 }} data-testid="wrapped" />
      </>,
      { direction },
    );
    touch();
    for (const id of ["column", "wrapped"]) {
      const labels = Array.from(one(id).querySelectorAll("label"));
      expect(new Set(labels.map((label) => box(label).top)).size, id).toBeGreaterThan(1);
      for (const label of labels)
        for (const dy of [-21, 21])
          expect.soft(label.contains(hit(label, 0, dy)), `${id} ${label.textContent} ${dy}`).toBe(true);
      // The mark moves with the option.
      for (const label of [labels[2]!, labels[1]!]) {
        await userEvent.click(label);
        const mark = one(id).querySelector(".aq-segment-mark")!;
        await expect.poll(() => Math.round(box(mark).top - box(label).top)).toBe(0);
        expect(box(mark).height).toBeCloseTo(box(label).height, 0);
      }
    }
  });

for (const direction of ["ltr", "rtl"] as const)
  test(`a tap on the arrow beside a clear button opens the list in ${direction}`, async () => {
    await render(<Select label="Station" clearable defaultValue="Pier" data={["Pier", "Jetty"]} />, { direction });
    touch();
    const arrow = document.querySelector("[data-combobox-chevron]")!;
    const clear = document.querySelector(".aq-clear")!;
    expect(clear.contains(hit(arrow, 0, 0))).toBe(false);
    const inward = direction === "ltr" ? -1 : 1;
    expect(clear.contains(hit(clear, inward * 24, 0))).toBe(true);
    expect(clear.contains(hit(clear, 0, 20))).toBe(true);
  });

test("steppers sit beside each other, down before up", async () => {
  await render(<NumberInput label="Depth" defaultValue={3} />);
  touch();
  const [up, down] = Array.from(document.querySelectorAll<HTMLElement>(".aq-step-control"));
  for (const control of [up!, down!]) {
    expect(box(control).width).toBeGreaterThanOrEqual(42);
    expect(box(control).height).toBeGreaterThanOrEqual(42);
  }
  expect(box(down!).right).toBeLessThanOrEqual(box(up!).left + 1);
  await userEvent.click(up!);
  await expect.element(page.getByLabelText("Depth")).toHaveValue("4");
});

test("fields and buttons take the medium height, and larger sizes keep theirs", async () => {
  await render(
    <>
      {(["xs", "sm", "md", "lg"] as const).map((size) => (
        <div key={size} data-testid={size}>
          <Button size={size}>Save</Button>
          <TextInput size={size} aria-label={size} />
        </div>
      ))}
    </>,
  );
  const heights = (size: string) =>
    Array.from(one(size).querySelectorAll("button, input"), (control) => box(control).height);
  expect(heights("sm")).toEqual([36, 36]);
  touch();
  for (const size of ["xs", "sm", "md"]) expect(heights(size), size).toEqual([44, 44]);
  expect(heights("lg")).toEqual([48, 48]);
  expect(getComputedStyle(one("xs").querySelector("input")!).fontSize).toBe("16px");
  expect(getComputedStyle(one("lg").querySelector("input")!).fontSize).toBe("18px");
});

test("a tall text area keeps its first line at the top, and chosen values sit in the middle", async () => {
  await render(
    <>
      <Textarea aria-label="Notes" rows={6} defaultValue="Calm" />
      <MultiSelect aria-label="Stations" size="xs" data={["Pier"]} defaultValue={["Pier"]} />
    </>,
  );
  touch();
  // Browsers do not tell where a text area draws its text, so compare the property that moves it.
  const notes = page.getByRole("textbox", { name: "Notes" }).element();
  expect(box(notes).height).toBeGreaterThan(100);
  expect(getComputedStyle(notes).alignContent).toBe("normal");
  const pill = document.querySelector(".aq-pill")!;
  const field = pill.closest(".aq-input")!;
  expect(box(field).height).toBe(44);
  expect(box(pill).top + box(pill).height / 2).toBeCloseTo(box(field).top + 22, 0);
});

for (const direction of ["ltr", "rtl"] as const)
  test(`a narrow number field keeps room for its value in ${direction}`, async () => {
    await render(
      <>
        {[90, 120, 200].map((width) => (
          <NumberInput key={width} aria-label={`${width}`} w={width} defaultValue={32} />
        ))}
      </>,
      { direction },
    );
    touch();
    for (const width of [90, 120, 200]) {
      const input = page.getByLabelText(`${width}`).element();
      const { paddingLeft, paddingRight } = getComputedStyle(input);
      expect.soft(box(input).width).toBe(width);
      // The number takes about 20 pixels.
      expect.soft(width - parseFloat(paddingLeft) - parseFloat(paddingRight), `${width}`).toBeGreaterThan(40);
      const [up, down] = Array.from(input.parentElement!.querySelectorAll(".aq-step-control"), box);
      const reserved = parseFloat(direction === "ltr" ? paddingRight : paddingLeft);
      if (width === 200) {
        expect(up!.top).toBe(down!.top);
        for (const { width: side, height } of [up!, down!]) expect(Math.min(side, height)).toBeGreaterThanOrEqual(42);
      } else {
        expect.soft(up!.bottom).toBeLessThanOrEqual(down!.top + 0.5);
        expect.soft(up!.width).toBeLessThanOrEqual(reserved);
      }
    }
  });

test("a rating fits a phone, and one that only shows a value keeps its size", async () => {
  await render(
    <div style={{ inlineSize: 343, overflow: "auto" }} data-testid="frame">
      <Rating defaultValue={3} data-testid="five" />
      <Rating defaultValue={3} count={10} data-testid="ten" />
      <Rating value={3} readOnly size="xs" data-testid="shown" />
      <Rating defaultValue={1} emptySymbol={<i>o</i>} fullSymbol={<i>x</i>} data-testid="own" />
    </div>,
  );
  const stars = (id: string) => Array.from(one(id).children, box);
  const drawn = (id: string) => box(one(id).querySelector("svg, i")!);
  const [shown, left] = [box(one("shown")), drawn("five").left];
  touch();
  expect([box(one("shown")).width, box(one("shown")).height]).toEqual([shown.width, shown.height]);
  for (const star of [...stars("five"), ...stars("own")]) expect([star.width, star.height]).toEqual([44, 44]);
  // The first star stays where the text above it begins.
  expect(drawn("five").left + drawn("five").width / 2).toBeCloseTo(left + 14, 0);
  const symbol = box(one("own").querySelector("i")!);
  expect(symbol.left + symbol.width / 2).toBeCloseTo(stars("own")[0]!.left + 22, 0);
  expect(one("frame").scrollWidth).toBe(343);
  for (const star of stars("ten")) {
    expect(star.width).toBeGreaterThan(28);
    expect(star.height).toBe(44);
  }
  // Ten in a row share the width, and each still answers for itself.
  await userEvent.click(one("ten").querySelectorAll("label")[8]!);
  await expect.element(page.getByRole("radio", { name: "8" }).last()).toHaveAttribute("data-active", "true");
});

test("two sliders of a color share no space, and the swatch lines up with them", async () => {
  await render(<ColorInput label="Marker" format="hexa" defaultValue="#aa3322ff" />);
  touch();
  await userEvent.click(page.getByLabelText("Marker"));
  // The square above them is a slider too.
  await expect.element(page.getByRole("slider").nth(2)).toBeVisible();
  const [hue, opacity] = [1, 2].map((index) => page.getByRole("slider").nth(index).element());
  for (const slider of [hue!, opacity!])
    for (const dy of [-21, 21]) expect(slider.contains(hit(slider, 0, dy)), `${dy}`).toBe(true);
  const swatch = box(hue!.parentElement!.nextElementSibling!);
  const middle = (box(hue!).top + box(opacity!).bottom) / 2;
  expect(swatch.top + swatch.height / 2).toBeCloseTo(middle, 0);
});

test("a region with the stylesheet of the tokens takes the same heights", async () => {
  const sheet = document.head.appendChild(document.createElement("style"));
  onTestFinished(() => sheet.remove());
  // The part of @aquarelle-ui/tokens/styles.css that sets the heights, loaded after the package.
  sheet.textContent = `@layer aquarelle { .aq-theme { ${declarations} } }`;
  await render(
    <div className="aq-theme">
      <Button size="sm">Save</Button>
    </div>,
  );
  const save = page.getByRole("button", { name: "Save" }).element();
  expect(box(save).height).toBe(36);
  touch();
  expect(box(save).height).toBe(44);
});

test("nothing in a compact composer jumps when a message is on its way", async () => {
  touch();
  await render(
    <div style={{ inlineSize: 343 }}>
      <Composer status="idle" onSend={() => new Promise<boolean>(() => {})} onStop={() => {}} onRetry={() => {}} />
    </div>,
  );
  const prompt = document.querySelector(".aq-prompt")!;
  const send = page.getByRole("button", { name: "Send" }).element();
  // The button looks as small as with a mouse. A finger reaches it in the space around it, up to the edge of the box.
  expect(box(send).height).toBe(28);
  expect(box(prompt).height).toBe(46);
  for (const [dx, dy] of [
    [-21.5, 0],
    [21.5, 0],
    [0, -21.5],
    [0, 21.5],
  ] as const)
    expect(hit(send, dx, dy)).toBe(send);
  expect(box(page.getByRole("textbox").element()).height).toBe(44);
  const middle = (element: Element) => box(element).top + box(element).height / 2;
  expect(middle(page.getByRole("textbox").element())).toBeCloseTo(middle(send), 0);
  const [height, top] = [box(prompt).height, box(send).top];
  await userEvent.fill(page.getByRole("textbox"), "Compare stations");
  await userEvent.click(send);
  await expect.element(page.getByText("Sending…")).toBeVisible();
  expect(box(prompt).height).toBe(height);
  expect(box(page.getByRole("button", { name: "Stop" }).element()).top).toBe(top);
});

test("a long message beside the button keeps its distance from the edge of a composer", async () => {
  touch();
  const labels = { failed: "Nothing was sent, because the station has no connection. ".repeat(3) };
  await render(
    <div style={{ inlineSize: 343 }}>
      <Composer
        status="failed"
        onSend={() => true}
        onStop={() => {}}
        onRetry={() => {}}
        labels={labels}
        controls={<Button size="xs">Attach</Button>}
      />
    </div>,
  );
  const words = page.getByRole("status").element().firstElementChild!;
  expect(box(words).height).toBeGreaterThan(60);
  expect(box(document.querySelector(".aq-prompt")!).bottom - box(words).bottom).toBeGreaterThanOrEqual(5);
});

test("the actions of a message stay small and share the space around them between fingers", async () => {
  touch();
  await render(
    <div style={{ inlineSize: 343, marginInline: 16 }}>
      <Transcript
        messages={[
          { id: "q", author: "user", parts: [{ type: "text", text: "Compare" }] },
          { id: "a", author: "assistant", parts: [{ type: "text", text: "South Pier" }] },
        ]}
        onRegenerate={() => {}}
        onEdit={() => {}}
      />
    </div>,
  );
  for (const name of ["Copy reply", "Regenerate", "Edit question"]) {
    const button = page.getByRole("button", { name }).element();
    expect(box(button)).toMatchObject({ width: 24, height: 24 });
    // The area of a reply action starts at its box, because the region cuts off what is further out.
    const [before, after] = name === "Edit question" ? [-21.5, 21.5] : [-11.5, 31];
    for (const [dx, dy] of [
      [before, 0],
      [after, 0],
      [0, -21.5],
      [0, 21.5],
    ] as const)
      expect(hit(button, dx, dy), name).toBe(button);
  }
});
