import type { ReactNode } from "react";
import { expect, test } from "vitest";

import {
  Autocomplete,
  Checkbox,
  CheckboxGroup,
  ColorInput,
  Fieldset,
  FileInput,
  MultiSelect,
  NumberInput,
  PasswordInput,
  PinInput,
  Radio,
  RadioGroup,
  Select,
  Switch,
  SwitchGroup,
  TagsInput,
  Textarea,
  TextInput,
} from "../src/index.js";
import { all, measure, one, schemes, token } from "./contrast.js";
import { render } from "./render.js";

const style = (element: Element, part?: string) => getComputedStyle(element, part);
const input = (id: string) => one(id).querySelector<HTMLElement>(".aq-input")!;
const file = new File(["1"], "notes.txt");

interface State {
  disabled?: boolean;
  readOnly?: boolean;
  error?: string;
  label?: string;
  required?: boolean;
}
/** Every kind of field. The keys name the test IDs. */
const kinds: Record<string, (props: State, filled: boolean) => ReactNode> = {
  text: (props, filled) => <TextInput placeholder="e.g. a station" {...(filled && { value: "Pier" })} {...props} />,
  area: (props, filled) => <Textarea placeholder="e.g. fog" {...(filled && { value: "Rain" })} {...props} />,
  number: (props, filled) => <NumberInput placeholder="e.g. 3" {...(filled && { value: 32 })} {...props} />,
  color: (props, filled) => <ColorInput placeholder="e.g. #fff" {...(filled && { value: "#225588" })} {...props} />,
  suggest: (props, filled) => (
    <Autocomplete placeholder="e.g. North" data={["Pier"]} {...(filled && { value: "Pier" })} {...props} />
  ),
  search: (props, filled) => (
    <Select placeholder="Pick one" searchable data={["Pier"]} {...(filled && { value: "Pier" })} {...props} />
  ),
  select: (props, filled) => (
    <Select placeholder="Pick one" data={["Pier"]} {...(filled && { value: "Pier" })} {...props} />
  ),
  password: (props, filled) => (
    <PasswordInput placeholder="Eight signs" {...(filled && { value: "secret" })} {...props} />
  ),
  several: (props, filled) => (
    <MultiSelect placeholder="Pick some" data={["Pier"]} {...(filled && { value: ["Pier"] })} {...props} />
  ),
  tags: (props, filled) => <TagsInput placeholder="Add names" {...(filled && { value: ["Pier"] })} {...props} />,
  file: (props, filled) => <FileInput placeholder="Choose notes" {...(filled && { value: file })} {...props} />,
};
const fields = (props: State, filled: boolean, prefix = "") =>
  Object.entries(kinds).map(([name, field]) => (
    <div key={name} data-testid={prefix + name}>
      {field(props, filled)}
    </div>
  ));
/** The element that holds the text of a field. A few kinds put an input or a line of text inside their box. */
const holder = (id: string) => one(id).querySelector<HTMLElement>(".aq-input input:not([type=hidden])") ?? input(id);
/** The color of the text that stands in for a value. */
const hint = (id: string) => {
  const line = one(id).querySelector(".mantine-FileInput-placeholder");
  return line ? style(line).color : style(holder(id), "::placeholder").color;
};

for (const appearance of schemes) {
  for (const [name, locked, wrap] of [
    ["the disabled prop", true, (children: ReactNode) => children],
    ["a disabled fieldset", false, (children: ReactNode) => <Fieldset disabled>{children}</Fieldset>],
  ] as const)
    test(`${appearance} values stay readable under ${name}, and the label steps back`, async () => {
      await render(wrap(fields({ disabled: locked, label: "Station", required: true }, true)), { appearance });
      for (const kind of Object.keys(kinds)) {
        expect.soft(style(input(kind)).opacity, kind).toBe("1");
        expect.soft(measure(holder(kind)).rest, kind).toBeGreaterThanOrEqual(4.5);
        const label = one(kind).querySelector(".aq-field-label")!;
        expect.soft(style(label).color, kind).toBe(token("--aq-text-muted"));
        expect.soft(style(label.querySelector("[aria-hidden]")!).display, kind).toBe("none");
      }
      for (const pill of all(".aq-pill")) expect(style(pill).color).toBe(token("--aq-text-muted"));
    });

  test(`${appearance} disabled code cells stay readable`, async () => {
    await render(<PinInput disabled value="48" />, { appearance });
    for (const cell of all(".aq-input").slice(0, 2)) expect(measure(cell).rest).toBeGreaterThanOrEqual(4.5);
  });

  test(`${appearance} disabled switches show whether they are on`, async () => {
    await render(
      <Fieldset disabled>
        <Switch label="Off" data-testid="off" />
        <Switch label="On" defaultChecked data-testid="on" />
      </Fieldset>,
      { appearance },
    );
    const parts = (id: string) => {
      const track = one(id).parentElement!.querySelector(".aq-switch-track")!;
      return { track: style(track), thumb: track.firstElementChild! };
    };
    const [off, on] = [parts("off"), parts("on")];
    expect(on.track.backgroundColor).not.toBe(off.track.backgroundColor);
    // The empty track has an edge, because its fill is close to the page.
    expect(off.track.boxShadow).toContain(token("--aq-border-control"));
    for (const { thumb } of [off, on]) {
      const probe = thumb.appendChild(document.createElement("i"));
      probe.style.color = style(thumb).backgroundColor;
      thumb.setAttribute("style", "background: none");
      expect(measure(probe).rest).toBeGreaterThanOrEqual(3);
    }
  });

  test(`${appearance} read-only fields look locked and keep their text at full strength`, async () => {
    const look = (id: string) => {
      const { backgroundColor, borderTopColor } = style(input(id));
      return [backgroundColor, borderTopColor, style(holder(id)).color];
    };
    await render(
      <>
        {fields({ readOnly: true }, true)}
        {fields({}, true, "open-")}
        {fields({ readOnly: true, error: "Ask the office." }, true, "wrong-")}
      </>,
      { appearance },
    );
    const quiet = [token("--aq-surface"), token("--aq-border"), token("--aq-text")];
    const raised = [token("--aq-surface-raised"), token("--aq-border-control"), token("--aq-text")];
    for (const kind of Object.keys(kinds)) {
      expect.soft(look(kind), kind).toEqual(quiet);
      expect.soft(look("open-" + kind), kind).toEqual(raised);
      // The edge still says that a locked value is wrong.
      expect.soft(look("wrong-" + kind)[1], kind).toBe(token("--aq-danger"));
    }
    const chevron = (id: string) => one(id).querySelector("[data-combobox-chevron]")!;
    for (const kind of ["search", "select", "several"]) {
      expect.soft(style(chevron(kind)).display, kind).toBe("none");
      expect.soft(style(chevron("open-" + kind)).display, kind).not.toBe("none");
    }
  });

  test(`${appearance} invalid fields keep the colors of their text`, async () => {
    await render(
      <>
        {fields({ error: "Enter a value." }, false)}
        {fields({ error: "Enter another value." }, true, "filled-")}
      </>,
      { appearance },
    );
    for (const kind of Object.keys(kinds)) {
      expect.soft(hint(kind), kind).toBe(token("--aq-text-placeholder"));
      expect.soft(style(holder("filled-" + kind)).color, kind).toBe(token("--aq-text"));
      expect.soft(style(input(kind)).borderTopColor, kind).toBe(token("--aq-danger"));
    }
  });

  test(`${appearance} required marks do not look like errors`, async () => {
    await render(<TextInput label="Station" required error="Enter a station." />, { appearance });
    expect(style(all(".aq-field-label [aria-hidden]")[0]!).color).toBe(token("--aq-text-muted"));
  });
}

test("a locked unit inside a field leaves the label of the field alone", async () => {
  await render(
    <div data-testid="depth">
      <TextInput
        required
        label="Depth"
        rightSection={<TextInput disabled aria-label="Unit" value="m" size="xs" />}
        rightSectionWidth={64}
      />
    </div>,
  );
  const label = one("depth").querySelector(".aq-field-label")!;
  expect(style(label).color).toBe(token("--aq-text"));
  expect(style(label.querySelector("[aria-hidden]")!).display).not.toBe("none");
});

test("a disabled field without a value does not look filled", async () => {
  await render(fields({ disabled: true }, false));
  for (const kind of Object.keys(kinds)) expect.soft(hint(kind), kind).toBe(token("--aq-text-disabled"));
});

test("a class of its own leaves a read-only field its look", async () => {
  await render(
    <div data-testid="own">
      <TextInput readOnly value="Pier" classNames={{ input: "aq-identifier" }} />
    </div>,
  );
  expect(style(input("own")).backgroundColor).toBe(token("--aq-surface"));
});

test("a group keeps its hint and error as far from the choices as a field does", async () => {
  const text = { label: "Alerts", description: "Pick any.", error: "Pick at least one." };
  await render(
    <>
      <div data-testid="text">
        <TextInput {...text} />
      </div>
      <div data-testid="radio">
        <RadioGroup {...text}>
          <Radio value="tide" label="Tide" />
        </RadioGroup>
      </div>
      <div data-testid="checkbox">
        <CheckboxGroup {...text}>
          <Checkbox value="tide" label="Tide" />
          <Checkbox value="wind" label="Wind" />
        </CheckboxGroup>
      </div>
      <div data-testid="switch">
        <SwitchGroup {...text} inputWrapperOrder={["label", "input", "description", "error"]}>
          <Switch value="tide" label="Tide" />
        </SwitchGroup>
      </div>
      <Checkbox label="Tide" description="Every day." error="Tick this." data-testid="single" />
    </>,
  );
  const gaps = (id: string, own: string) => {
    const content = Array.from(one(id).querySelectorAll(own));
    const [top, bottom] = [content[0]!, content.at(-1)!].map((element) => element.getBoundingClientRect());
    const help = one(id).querySelector(".aq-field-help")!.getBoundingClientRect();
    const error = one(id).querySelector(".aq-field-feedback")!.getBoundingClientRect();
    return help.top < top!.top
      ? [top!.top - help.bottom, error.top - bottom!.bottom]
      : [help.top - bottom!.bottom, error.top - help.bottom];
  };
  const near = (values: number[]) => values.map((value) => Math.round(value));
  expect(near(gaps("text", ".aq-input"))).toEqual([8, 8]);
  expect(near(gaps("radio", ".mantine-Radio-root"))).toEqual([8, 8]);
  expect(near(gaps("checkbox", ".mantine-Checkbox-root"))).toEqual([8, 8]);
  expect(near(gaps("switch", ".mantine-Switch-root"))).toEqual([8, 0]);
  // The words beside a single choice belong to its label, so they stay close.
  const words = one("single").closest(".mantine-Checkbox-root")!.querySelectorAll("label, .aq-field-help, [id$=error]");
  expect(words).toHaveLength(3);
  for (const word of Array.from(words).slice(1)) expect(parseFloat(style(word).marginTop)).toBeLessThan(8);
});

test("date and time fields show the focus ring in every engine", async () => {
  const types = ["date", "time", "datetime-local", "month", "week"];
  await render(types.map((type) => <TextInput key={type} type={type} aria-label={type} />));
  for (const field of all(".aq-input") as HTMLElement[]) {
    field.focus();
    expect(document.activeElement).toBe(field);
    const { outlineStyle, outlineWidth, outlineColor } = style(field);
    expect
      .soft([outlineStyle, outlineWidth, outlineColor], field.getAttribute("type")!)
      .toEqual(["solid", "2px", token("--aq-focus")]);
  }
});

test("a disabled file field keeps its file", async () => {
  await render(
    <>
      <div data-testid="off">
        <FileInput label="Notes" clearable disabled value={file} />
      </div>
      <div data-testid="on">
        <FileInput label="Notes" clearable value={file} />
      </div>
    </>,
  );
  const clear = (id: string) => one(id).querySelector<HTMLElement>(".aq-clear, .mantine-CloseButton-root");
  expect(clear("on")!.checkVisibility()).toBe(true);
  // Hidden from the pointer, the keyboard and screen readers alike.
  expect(clear("off")?.checkVisibility() ?? false).toBe(false);
  expect(one("off").textContent).toContain("notes.txt");
});
