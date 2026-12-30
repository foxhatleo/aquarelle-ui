import { expect, onTestFinished, test } from "vitest";
import { commands, page, server, userEvent } from "vitest/browser";

import { DataTable } from "../src/data/index.js";
import { ConfirmDialog } from "../src/feedback/index.js";
import { UploadQueue } from "../src/forms/index.js";
import {
  ActionIcon,
  Autocomplete,
  Button,
  Checkbox,
  Chip,
  ColorInput,
  Drawer,
  FileInput,
  Modal,
  MultiSelect,
  NativeSelect,
  NumberInput,
  Pagination,
  PasswordInput,
  PinInput,
  Progress,
  ProgressLabel,
  ProgressRoot,
  ProgressSection,
  Radio,
  Rating,
  ScrollRegion,
  SegmentedControl,
  Select,
  SkipLink,
  Slider,
  Stepper,
  Switch,
  Tabs,
  TagsInput,
  Textarea,
  TextInput,
} from "../src/index.js";
import { CommandPalette } from "../src/workspace/index.js";
import { blend, one, paint } from "./contrast.js";
import { carry, drag } from "./drag.js";
import { render } from "./render.js";

import "../src/data/styles.css";
import "../src/feedback/styles.css";
import "../src/forms/styles.css";
import "../src/workspace/styles.css";

const forced = test.skipIf(server.browser === "webkit");
/** Turn on the mode the way a Windows contrast theme does, for one test. */
async function forceColors() {
  onTestFinished(() => commands.forcedColors("none"));
  await commands.forcedColors("active");
  expect(matchMedia("(forced-colors: active)").matches).toBe(true);
}
const system = (color: string) => blend(paint("Canvas"), paint(color));
const style = (element: Element, pseudo?: string) => {
  const { backgroundColor, color, outlineColor, outlineStyle } = getComputedStyle(element, pseudo);
  return {
    fill: blend(paint("Canvas"), backgroundColor),
    ink: blend(paint("Canvas"), color),
    ring: outlineStyle === "none" ? undefined : blend(paint("Canvas"), outlineColor),
  };
};
const within = (id: string, selector: string) => one(id).querySelector<HTMLElement>(selector)!;
const icons = { fill: "none", stroke: "currentColor", viewBox: "0 0 10 10" };

const choices = (disabled: boolean, own: { color?: "warning" } = {}) => (
  <div data-testid="choices">
    <Chip checked readOnly {...own} disabled={disabled} wrapperProps={{ "data-testid": "chip" }}>
      Sand
    </Chip>
    <Pagination total={3} value={2} {...own} disabled={disabled} data-testid="pages" />
    <SegmentedControl
      aria-label="View"
      data={["List", "Map"]}
      value="Map"
      {...own}
      disabled={disabled}
      data-testid="segments"
    />
    <Checkbox.Indicator checked disabled={disabled} data-testid="box" />
    <Radio.Indicator checked disabled={disabled} data-testid="dot" />
    <Button variant="default" aria-pressed disabled={disabled} data-testid="wrap">
      Wrap
    </Button>
    <ActionIcon variant="subtle" aria-pressed aria-label="Pin" disabled={disabled} data-testid="pin">
      <svg {...icons} width={16}>
        <path d="M1 1l8 8" />
      </svg>
    </ActionIcon>
  </div>
);
const chosen = () => ({
  chip: within("chip", "label"),
  page: within("pages", "[data-active]"),
  segment: within("segments", "label[data-active]"),
  box: one("box"),
  dot: one("dot"),
  wrap: one("wrap"),
  pin: one("pin"),
});

for (const color of [undefined, "warning"] as const)
  forced(`every chosen control${color ? " with its own color" : ""} takes the system's selection colors`, async () => {
    await render(choices(false, color ? { color } : {}));
    await forceColors();
    for (const [name, element] of Object.entries(chosen())) {
      await expect.poll(() => style(element).fill, { message: name }).toEqual(system("Highlight"));
      // The mark of an indicator is its only content, so its own color counts.
      const words = element.querySelector("svg") ?? element;
      await expect.poll(() => style(words).ink, { message: name }).toEqual(system("HighlightText"));
    }
    for (const other of [within("pages", "button:not([data-active])"), within("segments", "label:not([data-active])")])
      expect(style(other).fill).not.toEqual(system("Highlight"));
  });

forced("a disabled choice stays marked in the system's gray", async () => {
  const { rerender } = await render(choices(true));
  await forceColors();
  const { segment, ...rest } = chosen();
  // Mantine marks no option of a disabled control as active, so its mark carries the choice.
  expect(segment).toBeNull();
  const mark = within("segments", ".aq-segment-mark");
  expect(style(mark).ring).toEqual(system("GrayText"));
  expect(mark.getBoundingClientRect().left).toBeGreaterThan(one("segments").getBoundingClientRect().left + 20);
  for (const [name, element] of Object.entries(rest))
    await expect.poll(() => style(element).fill, { message: name }).toEqual(system("GrayText"));
  await rerender(<fieldset disabled>{choices(false)}</fieldset>);
  for (const name of ["chip", "segment", "wrap", "pin"] as const)
    await expect.poll(() => style(chosen()[name]).fill, { message: name }).toEqual(system("GrayText"));
  // HTML keeps the controls in the first legend enabled.
  await rerender(
    <fieldset disabled>
      <legend>{choices(false)}</legend>
    </fieldset>,
  );
  for (const name of ["chip", "segment", "wrap", "pin"] as const)
    await expect.poll(() => style(chosen()[name]).fill, { message: name }).toEqual(system("Highlight"));
});

forced("the focus ring of a chosen control stays apart from its fill", async () => {
  // A phone shows the page count instead of the numbers.
  await page.viewport(800, 700);
  await render(choices(false));
  await forceColors();
  within("chip", "input").focus();
  await userEvent.keyboard("{Shift}");
  for (const [input, target] of [
    [within("chip", "input"), chosen().chip],
    [within("segments", "input:checked"), chosen().segment],
    [chosen().page, chosen().page],
    [chosen().wrap, chosen().wrap],
  ] as const) {
    input.focus();
    expect(style(target).ring).toEqual(system("Highlight"));
    expect(parseFloat(getComputedStyle(target).outlineOffset)).toBeGreaterThan(0);
  }
});

forced("a slider and a progress bar show their value and their whole length", async () => {
  await render(
    <>
      <Slider aria-label="Depth" defaultValue={40} data-testid="slider" />
      <Slider aria-label="Rest" defaultValue={40} inverted data-testid="inverted" />
      <Slider aria-label="Fixed" defaultValue={40} disabled data-testid="fixed" />
      <Slider aria-label="Fixed rest" defaultValue={40} disabled inverted data-testid="fixed-rest" />
      <Progress aria-label="Import" value={60} data-testid="progress" />
      <ProgressRoot size="xl" data-testid="parts">
        <ProgressSection value={30} color="jade">
          <ProgressLabel>Notes</ProgressLabel>
        </ProgressSection>
        <ProgressSection value={20} color="amber" />
      </ProgressRoot>
    </>,
  );
  await forceColors();
  const track = (id: string) => within(id, ".aq-slider-track");
  const bar = (id: string) => track(id).firstElementChild!;
  const [highlight, canvas, gray] = ["Highlight", "Canvas", "GrayText"].map(system);
  expect([style(track("slider"), "::before").fill, style(bar("slider")).fill]).toEqual([canvas, highlight]);
  expect([style(track("inverted"), "::before").fill, style(bar("inverted")).fill]).toEqual([highlight, canvas]);
  expect([style(track("fixed"), "::before").fill, style(bar("fixed")).fill]).toEqual([canvas, gray]);
  expect([style(track("fixed-rest"), "::before").fill, style(bar("fixed-rest")).fill]).toEqual([gray, canvas]);
  for (const id of ["slider", "inverted", "fixed", "fixed-rest"])
    expect(style(track(id), "::before").ring).toEqual(system("CanvasText"));
  for (const id of ["progress", "parts"]) {
    expect(style(one(id)).fill).toEqual(canvas);
    expect(style(one(id)).ring).toEqual(system("CanvasText"));
    for (const section of one(id).children) expect(style(section).fill).toEqual(highlight);
  }
  expect(style(within("parts", ":scope > * > *")).ink).toEqual(system("HighlightText"));
  // Two parts in one color need a line between them.
  const [first] = one("parts").children;
  expect(getComputedStyle(first!).borderInlineEnd).toBe(`1px solid ${paint("Canvas")}`);
});

forced("a chosen card has the system's edge, also without an indicator", async () => {
  await render(<Radio.Card checked>Coast</Radio.Card>);
  await forceColors();
  const { borderTopColor } = getComputedStyle(document.querySelector("[role=radio]")!);
  expect(blend(paint("Canvas"), borderTopColor)).toEqual(system("Highlight"));
});

forced("a disabled switch keeps its outline and position", async () => {
  await render(
    <>
      <Switch label="Off" disabled />
      <Switch label="On" disabled defaultChecked />
    </>,
  );
  await forceColors();
  const [off, on] = Array.from(document.querySelectorAll(".aq-switch-track"));
  const start = (track: Element) => {
    const thumb = track.querySelector("[class*=thumb]")!;
    expect(style(thumb).fill).toEqual(system("GrayText"));
    return thumb.getBoundingClientRect().left - track.getBoundingClientRect().left;
  };
  for (const track of [off!, on!]) {
    expect(style(track).ring).toEqual(system("GrayText"));
    expect(style(track).fill).toEqual(system("Canvas"));
  }
  expect(start(on!)).toBeGreaterThan(start(off!) + 10);
});

const edge = (element: Element) => blend(paint("Canvas"), getComputedStyle(element).borderTopColor);

forced("a disabled field of every kind turns gray with its label and values", async () => {
  const props = { label: "Station", disabled: true };
  const list = { data: ["Pier"], ...props };
  await render(
    <>
      <TextInput {...props} value="Pier" readOnly />
      <TextInput {...props} variant="filled" value="Pier" readOnly />
      <Textarea {...props} value="Pier" readOnly />
      <NumberInput {...props} value={3} />
      <PasswordInput {...props} value="Pier" readOnly />
      <ColorInput {...props} value="#225588" />
      <FileInput {...props} value={new File(["1"], "pier.csv")} />
      <NativeSelect {...list} />
      <Select {...list} value="Pier" />
      <Autocomplete {...list} value="Pier" />
      <MultiSelect {...list} value={["Pier"]} />
      <TagsInput {...list} value={["Pier"]} />
      <PinInput disabled length={1} value="4" />
      <TextInput label="Open" value="Pier" readOnly data-testid="open" />
    </>,
  );
  await forceColors();
  const gray = system("GrayText");
  const [open, ...fields] = Array.from(document.querySelectorAll(".aq-input")).toReversed();
  expect(fields).toHaveLength(13);
  for (const field of fields) {
    const name = field.closest("[class*=-root]")!.className;
    await expect.poll(() => style(field).ink, { message: name }).toEqual(gray);
    expect.soft(edge(field), name).toEqual(gray);
  }
  const [ready, ...labels] = Array.from(document.querySelectorAll(".aq-field-label")).toReversed();
  expect(labels).toHaveLength(12);
  for (const label of labels) expect.soft(style(label).ink).toEqual(gray);
  const values = Array.from(document.querySelectorAll(".aq-pill"));
  expect(values).toHaveLength(2);
  for (const value of values) expect.soft(style(value).ink).toEqual(gray);
  for (const element of [open!, ready!]) expect(style(element).ink).not.toEqual(gray);
  expect(edge(open!)).not.toEqual(gray);
});

forced("a button that keeps its focus while it is disabled turns gray", async () => {
  await render(
    <>
      {(["filled", "default", "subtle"] as const).map((variant) => (
        <div key={variant}>
          <Button variant={variant} data-disabled aria-disabled className="off">
            Previous
          </Button>
          <ActionIcon variant={variant} data-disabled aria-disabled aria-label="Next" className="off">
            x
          </ActionIcon>
        </div>
      ))}
      <Button variant="default" data-testid="on">
        Retry
      </Button>
    </>,
  );
  await forceColors();
  const off = Array.from(document.querySelectorAll(".off"));
  expect(off).toHaveLength(6);
  for (const button of off) {
    await expect.poll(() => style(button).ink, { message: button.outerHTML }).toEqual(system("GrayText"));
    expect.soft(edge(button), button.outerHTML).toEqual(system("GrayText"));
  }
  expect(style(one("on")).ink).not.toEqual(system("GrayText"));
});

forced("a color stays visible in its field and in the picker", async () => {
  await render(
    <>
      <ColorInput
        label="Marker"
        defaultValue="#c0392b"
        format="hexa"
        swatches={["#c0392b", "#2f6f73"]}
        defaultDropdownOpened
      />
      <ColorInput label="Track" data-testid="empty" />
    </>,
  );
  await expect.element(page.getByRole("slider").first()).toBeVisible();
  await forceColors();
  const parts = {
    preview: document.querySelector(".aq-color-preview")!,
    swatch: document.querySelector("[data-swatch]")!,
    area: page.getByRole("slider").nth(0).element(),
    hue: page.getByRole("slider").nth(1).element(),
    opacity: page.getByRole("slider").nth(2).element(),
    mix: document.querySelector(".mantine-ColorInput-preview")!,
  };
  // The fill of a slider is a little longer than the slider, so its edge is on the fill.
  for (const [name, part] of Object.entries(parts))
    expect
      .soft(
        [part, ...part.children].map((shape) => style(shape).ring),
        name,
      )
      .toContainEqual(system("CanvasText"));
  const inside = (part: Element) => Array.from(part.children, (child) => getComputedStyle(child));
  for (const part of [parts.preview, parts.swatch, parts.mix])
    expect.soft(inside(part).map(({ backgroundColor }) => backgroundColor)).toContain("rgb(192, 57, 43)");
  for (const part of [parts.area, parts.hue, parts.opacity])
    expect.soft(inside(part).some(({ backgroundImage }) => backgroundImage.includes("gradient"))).toBe(true);
  // An empty field has a cross instead of a color.
  const empty = document.querySelectorAll(".aq-color-preview")[1]!;
  expect(getComputedStyle(empty).backgroundImage).toContain(paint("CanvasText"));
});

forced("the current step and the line between steps show without color", async () => {
  await page.viewport(800, 700);
  await render(
    (["horizontal", "vertical"] as const).map((orientation) => (
      <Stepper key={orientation} active={1} orientation={orientation} data-testid={orientation}>
        <Stepper.Step label="Collect" />
        <Stepper.Step label="Review" />
        <Stepper.Step label="Publish" />
      </Stepper>
    )),
  );
  await forceColors();
  for (const id of ["horizontal", "vertical"]) {
    const [, current, next] = Array.from(one(id).querySelectorAll(".mantine-Stepper-stepIcon"));
    await expect.poll(() => edge(current!), { message: id }).toEqual(system("Highlight"));
    expect(edge(next!), id).not.toEqual(system("Highlight"));
    expect(style(current!).fill, id).toEqual(system("Canvas"));
    expect(style(current!).ink, id).toEqual(system("CanvasText"));
  }
  const lines = Array.from(one("horizontal").querySelectorAll(".mantine-Stepper-separator"));
  expect(lines).toHaveLength(2);
  for (const line of lines) expect(style(line).fill).toEqual(system("CanvasText"));
});

const close = () => {};
const dialogs = {
  Modal: <Modal opened onClose={close} title="Notes" />,
  Drawer: <Drawer opened onClose={close} title="Notes" />,
  ConfirmDialog: (
    <ConfirmDialog opened onOpenedChange={close} title="Archive the log?" confirmLabel="Archive" onConfirm={close}>
      The log becomes read-only.
    </ConfirmDialog>
  ),
  CommandPalette: <CommandPalette opened onOpenedChange={close} commands={[{ id: "a", label: "Open", run: close }]} />,
};
for (const [name, dialog] of Object.entries(dialogs))
  forced(`the content of ${name} has an edge`, async () => {
    await page.viewport(800, 700);
    await render(dialog);
    await forceColors();
    const content = page.getByRole("dialog").element();
    const { borderStyle, borderWidth } = getComputedStyle(content);
    expect([borderStyle, borderWidth]).toEqual(["solid", "1px"]);
    expect(edge(content)).toEqual(system("CanvasText"));
  });

forced("an unstyled field keeps its text apart from the edge that this mode gives it", async () => {
  const options = { "aria-label": "Effort", data: ["High effort"], variant: "unstyled" } as const;
  await render(
    <>
      <NativeSelect {...options} />
      <style>{".fit { field-sizing: content }"}</style>
      <div style={{ inlineSize: "fit-content" }}>
        <NativeSelect {...options} rightSectionWidth={24} classNames={{ input: "fit" }} />
      </div>
      <TextInput aria-label="Station" variant="unstyled" />
      <TextInput aria-label="Search" variant="unstyled" leftSection="x" leftSectionWidth={30} />
    </>,
  );
  const fields = Array.from(document.querySelectorAll<HTMLElement>(".aq-input"));
  const space = () =>
    fields.map((field) => {
      const { paddingInlineStart, paddingInlineEnd } = getComputedStyle(field);
      return [paddingInlineStart, paddingInlineEnd].map(parseFloat);
    });
  const room = () => fields[1]!.clientWidth - space()[1]!.reduce((sum, side) => sum + side);
  const before = room();
  const [, , text] = space();
  expect(text).toEqual([0, 0]);
  await forceColors();
  for (const field of fields) expect(getComputedStyle(field).borderInlineStartStyle).toBe("solid");
  const [fixed, sized, station, search] = space();
  expect([fixed![0], sized, station]).toEqual([4, [4, 24], [4, 4]]);
  expect(search).toEqual([30, 4]);
  // A select that follows its option grows with the space, so its words still fit.
  expect(room()).toBeCloseTo(before, 0);
});

for (const direction of ["ltr", "rtl"] as const)
  forced(`Clear search stands apart from the message beside it in ${direction}`, async () => {
    await page.viewport(800, 700);
    const query = { search: "zzz", page: 1, sort: null };
    await render(<DataTable caption="Stations" columns={[]} rows={["Pier"]} getId={String} query={query} />, {
      direction,
    });
    await forceColors();
    const button = page.getByRole("button", { name: "Clear search" }).element().getBoundingClientRect();
    const message = page
      .getByText(/No rows match/)
      .element()
      .getBoundingClientRect();
    expect(direction === "ltr" ? button.left - message.right : message.left - button.right).toBeCloseTo(4, 0);
  });

forced("the focus ring has one color on every control", async () => {
  await page.viewport(800, 700);
  await render(
    <>
      <SkipLink href="#rows">Skip</SkipLink>
      <TextInput aria-label="Station" data-testid="field" />
      <Button data-testid="button">Save</Button>
      <Button.Group>
        <Button data-testid="grouped">Export</Button>
      </Button.Group>
      <Chip wrapperProps={{ "data-testid": "chip" }}>Sand</Chip>
      <Tabs variant="pills" defaultValue="map" data-testid="pills">
        <Tabs.List>
          <Tabs.Tab value="map">Map</Tabs.Tab>
          <Tabs.Tab value="list">List</Tabs.Tab>
        </Tabs.List>
      </Tabs>
      <Checkbox aria-label="Tide" data-testid="box" />
      <Switch aria-label="Alerts" data-testid="switch" />
      <Slider aria-label="Depth" data-testid="slider" />
      <Rating data-testid="rating" />
      <Stepper active={1} orientation="vertical" data-testid="steps">
        <Stepper.Step label="Collect" />
        <Stepper.Step label="Review" />
      </Stepper>
      <ScrollRegion label="Rows" data-testid="region">
        <div style={{ inlineSize: 2000 }}>Rows</div>
      </ScrollRegion>
      <UploadQueue label="Files" upload={async () => {}} />
      <DataTable
        caption="Stations"
        columns={[{ id: "name", label: "Name", value: (row: { name: string }) => row.name, sortable: true }]}
        rows={[{ name: "Pier" }]}
        getId={(row) => row.name}
        rowLabel={(row) => row.name}
      />
    </>,
  );
  await forceColors();
  // Focus counts as visible after a key.
  await userEvent.keyboard("{Shift}");
  const find = (selector: string) => document.querySelector<HTMLElement>(selector)!;
  const rings: Record<string, [focused: HTMLElement, drawn: HTMLElement, pseudo?: string]> = {
    skip: [find(".aq-skip-link"), find(".aq-skip-link")],
    field: [one("field"), one("field")],
    button: [one("button"), one("button")],
    grouped: [one("grouped"), one("grouped")],
    chip: [within("chip", "input"), within("chip", "label")],
    pill: [within("pills", "button"), within("pills", "button")],
    "other pill": [within("pills", "button + button"), within("pills", "button + button")],
    box: [one("box"), one("box")],
    switch: [one("switch"), find(".aq-switch-track")],
    slider: [within("slider", "[role=slider]"), within("slider", "[role=slider]")],
    rating: [within("rating", "input"), within("rating", "input + label")],
    done: [within("steps", "button"), within("steps", ".aq-step-icon")],
    step: [within("steps", "button + button"), within("steps", "button + button .aq-step-icon")],
    region: [one("region"), one("region")],
    upload: [find(".aq-upload-picker input"), find(".aq-upload-picker")],
    sort: [find("thead button"), find("thead button"), "::after"],
  };
  for (const [name, [focused, drawn, pseudo]] of Object.entries(rings)) {
    // Firefox does not count focus from a script as visible by itself.
    focused.focus({ focusVisible: true } as FocusOptions);
    await expect.poll(() => style(drawn, pseudo).ring, { message: name }).toEqual(system("Highlight"));
  }
});

forced("files over a field give it an edge in the highlight color of the system", async () => {
  await render(
    <>
      <FileInput label="Notes" data-testid="notes" />
      <UploadQueue label="Files" upload={async () => {}} />
    </>,
  );
  await forceColors();
  for (const area of [one("notes"), document.querySelector(".aq-upload-area")!]) {
    expect(style(area).ring).toBeUndefined();
    await drag("dragover", area, carry(new File(["1"], "march.csv")));
    expect(style(area).ring).toEqual(system("Highlight"));
  }
});
