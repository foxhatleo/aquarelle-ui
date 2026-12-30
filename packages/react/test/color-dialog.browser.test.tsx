import { useState } from "react";
import { expect, test, vi } from "vitest";
import { commands, page, userEvent } from "vitest/browser";

import { ColorInput, Modal, type ColorInputProps } from "../src/index.js";
import { render } from "./render.js";

const dialog = page.getByRole("dialog", { name: "Color picker" });
const opener = page.getByRole("button", { name: "Open color picker" });
const marker = page.getByRole("textbox", { name: "Marker" });
const area = dialog.getByRole("slider", { name: "Saturation and brightness" });
const hue = dialog.getByRole("slider", { name: "Hue" });
const number = (name: string) => dialog.getByRole("spinbutton", { name, exact: true });
const use = dialog.getByRole("button", { name: "Use color" });
const cancel = dialog.getByRole("button", { name: "Cancel" });
const hex = dialog.getByRole("textbox", { name: "Hex" });
const numbers = (names = ["Red", "Green", "Blue", "Hue", "Saturation", "Lightness"]) =>
  names.map((name) => (number(name).element() as HTMLInputElement).value).join(" ");

type Target = typeof opener;
/** Move focus or press a button without the pointer, which every test file in Firefox has to wait for. */
const focus = (target: Target) => (target.element() as HTMLElement).focus();
async function press(target: Target) {
  await expect.element(target).toBeVisible();
  (target.element() as HTMLElement).click();
}
/** Open the dialog and wait until it holds the focus. */
async function open() {
  focus(marker);
  await press(opener);
  await expect.element(area).toHaveFocus();
}
async function show(props: ColorInputProps = {}, options?: Parameters<typeof render>[1]) {
  const calls = { change: vi.fn(), end: vi.fn(), dropdown: vi.fn() };
  const field = (
    <ColorInput
      label="Marker"
      defaultValue="#225588"
      onChange={calls.change}
      onChangeEnd={calls.end}
      onDropdownChange={calls.dropdown}
      {...(props as object)}
    />
  );
  return { ...calls, ...(await render(field, options)) };
}

test("the dialog holds the focus and gives it back without opening the picker again", async () => {
  const { dropdown } = await show();
  await userEvent.click(marker);
  await userEvent.click(opener);
  await expect.element(area).toHaveFocus();
  await expect.element(opener).not.toBeInTheDocument();
  expect(numbers()).toBe("34 85 136 210 60 33");
  expect(await commands.audit()).toEqual([]);
  await userEvent.click(cancel);
  await expect.element(dialog).not.toBeInTheDocument();
  await expect.element(marker).toHaveFocus();
  await expect.element(opener).not.toBeInTheDocument();
  expect(dropdown.mock.calls).toEqual([[true], [false]]);
  // The field answers as before.
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(opener).toBeVisible();
});

test("the keyboard reaches the button from the field and leaves in both directions", async () => {
  await render(
    <>
      <button>First</button>
      <ColorInput label="Marker" withEyeDropper={false} />
      <button>Last</button>
    </>,
  );
  const marked = page.getByRole("textbox", { name: "Marker" });
  focus(marked);
  await userEvent.keyboard("{Tab}");
  await expect.element(opener).toHaveFocus();
  await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
  await expect.element(marked).toHaveFocus();
  await expect.element(opener).toBeVisible();
  await userEvent.keyboard("{Tab}{Escape}");
  await expect.element(marked).toHaveFocus();
  await expect.element(opener).not.toBeInTheDocument();
  await userEvent.keyboard("{ArrowDown}{Tab}{Enter}");
  await expect.element(area).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await expect.element(marked).toHaveFocus();
});

for (const [format, before, after] of [
  ["hex", "#225588", "#c85588"],
  ["hexa", "#22558880", "#c8558880"],
  ["rgb", "rgb(34, 85, 136)", "rgb(200, 85, 136)"],
  ["rgba", "rgba(34, 85, 136, 0.5)", "rgba(200, 85, 136, 0.5)"],
  ["hsl", "hsl(210, 60%, 33%)", "hsl(333, 51%, 56%)"],
  ["hsla", "hsla(210, 60%, 33%, 0.5)", "hsla(333, 51%, 56%, 0.5)"],
] as const)
  test(`Use color reports the color once as ${format}, and nothing before`, async () => {
    const { change, end } = await show({ format, defaultValue: before });
    await open();
    await userEvent.fill(number("Red"), "200");
    focus(hue);
    await userEvent.fill(number("Red"), "34");
    await userEvent.fill(hex, "#c85588");
    // Only a color with an opacity has a field and a slider for it.
    await expect.element(number("Opacity")).toHaveLength(before.includes("a") || format === "hexa" ? 1 : 0);
    expect(change).not.toHaveBeenCalled();
    expect(end).not.toHaveBeenCalled();
    await press(use);
    await expect.element(marker).toHaveFocus();
    expect(change.mock.calls).toEqual([[after]]);
    expect(end.mock.calls).toEqual([[after]]);
    await expect.element(marker).toHaveValue(after);
  });

for (const way of ["Cancel", "Escape", "Close"])
  test(`${way} changes nothing, also for a form around the field`, async () => {
    const heard = vi.fn();
    const calls = { change: vi.fn(), end: vi.fn() };
    await render(
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- Listens as an application does.
      <form onChange={heard} onSubmit={heard}>
        <ColorInput label="Marker" defaultValue="#225588" onChange={calls.change} onChangeEnd={calls.end} />
      </form>,
    );
    await open();
    await userEvent.fill(number("Lightness"), "80");
    await userEvent.fill(hex, "#ffffff");
    if (way === "Escape") await userEvent.keyboard("{Escape}");
    else await press(dialog.getByRole("button", { name: way }));
    await expect.element(marker).toHaveFocus();
    await expect.element(marker).toHaveValue("#225588");
    for (const call of [heard, calls.change, calls.end]) expect(call).not.toHaveBeenCalled();
    // The next visit starts from the field again.
    await press(marker);
    await press(opener);
    await expect.element(hex).toHaveValue("#225588");
  });

test("Enter in a field takes the color without submitting the form", async () => {
  const submit = vi.fn((event: React.FormEvent) => event.preventDefault());
  const change = vi.fn();
  await render(
    <form onSubmit={submit}>
      <ColorInput label="Marker" onChange={change} />
      <button>Save</button>
    </form>,
  );
  await open();
  // Three digits are taken with Enter although six may follow.
  await userEvent.fill(hex, "#369");
  await userEvent.keyboard("{Enter>}");
  await expect.element(marker).toHaveFocus();
  expect(change.mock.calls).toEqual([["#336699"]]);
  const held = new KeyboardEvent("keydown", { key: "Enter", repeat: true, bubbles: true, cancelable: true });
  expect(marker.element().dispatchEvent(held)).toBe(false);
  await userEvent.keyboard("{/Enter}");
  expect(submit).not.toHaveBeenCalled();
});

test("typing is never rewritten, and the text settles when the field loses focus", async () => {
  await show();
  await open();
  const red = number("Red");
  await userEvent.clear(red);
  await expect.element(red).toHaveValue("");
  expect(numbers(["Green", "Blue", "Hue"])).toBe("85 136 210");
  await userEvent.type(red, "0300");
  await expect.element(red).toHaveValue("0300");
  await expect.element(hex).toHaveValue("#ff5588");
  focus(number("Hue"));
  await expect.element(red).toHaveValue("255");
  await userEvent.fill(hex, "#12");
  focus(red);
  await expect.element(hex).toHaveValue("#ff5588");
  await userEvent.fill(hex, "#abc");
  // It may be the start of six digits.
  await expect.element(red).toHaveValue("255");
  focus(red);
  await expect.element(hex).toHaveValue("#aabbcc");
  await userEvent.fill(red, "7x");
  await userEvent.keyboard("{Shift>}{ArrowUp}{/Shift}{ArrowDown}");
  await expect.element(red).toHaveValue("179");
});

test("hue and saturation come back after gray, black and white", async () => {
  await show();
  await open();
  for (const [name, value] of [
    ["Lightness", "0"],
    ["Lightness", "100"],
    ["Lightness", "33"],
    ["Saturation", "0"],
    ["Saturation", "60"],
  ] as const)
    await userEvent.fill(number(name), value);
  expect(numbers()).toBe("34 84 135 210 60 33");
  focus(area);
  await userEvent.keyboard("{Home}{End}");
  await expect.element(number("Hue")).toHaveValue("210");
});

test("the area and the sliders follow the keys and say where they are", async () => {
  await show({ format: "hexa", defaultValue: "#22558880" });
  await open();
  await expect.element(area).toHaveAttribute("aria-valuetext", "Saturation 75%, brightness 53%");
  await userEvent.keyboard("{ArrowRight}{PageUp}");
  await expect.element(area).toHaveAttribute("aria-valuetext", "Saturation 76%, brightness 63%");
  await userEvent.keyboard("{Tab}{Shift>}{ArrowLeft}{/Shift}{ArrowUp}");
  await expect.element(hue).toHaveFocus();
  await expect.element(hue).toHaveAttribute("aria-valuetext", "201°");
  await expect.element(number("Hue")).toHaveValue("201");
  await userEvent.keyboard("{Tab}{Home}{PageUp}");
  const opacity = dialog.getByRole("slider", { name: "Opacity" });
  await expect.element(opacity).toHaveAttribute("aria-valuetext", "10%");
  await expect.element(number("Opacity")).toHaveValue("10");
});

test("a drag is read once, when it ends", async () => {
  await show();
  await open();
  const { left, top, width } = area.element().getBoundingClientRect();
  const move = (type: string, x: number, y: number) =>
    (type === "mousedown" ? area.element() : document).dispatchEvent(
      new MouseEvent(type, { clientX: left + x, clientY: top + y, bubbles: true, cancelable: true }),
    );
  const status = dialog.getByRole("status");
  const read: string[] = [];
  const watch = new MutationObserver(() => read.push(status.element().textContent!));
  watch.observe(status.element(), { childList: true, characterData: true, subtree: true });
  move("mousedown", 10, 10);
  for (const x of [20, 40, 60, width]) {
    move("mousemove", x, 0);
    await new Promise(requestAnimationFrame);
  }
  await expect.element(hex).toHaveValue("#0080ff");
  await new Promise((done) => setTimeout(done, 800));
  expect(read).toEqual([]);
  await expect.element(area).toHaveAttribute("aria-valuetext", "Saturation 75%, brightness 53%");
  move("mouseup", width, 0);
  await expect.element(area).toHaveAttribute("aria-valuetext", "Saturation 100%, brightness 100%");
  await expect.poll(() => read).toEqual(["New color #0080ff"]);
  watch.disconnect();
});

test("an empty field starts from the accent and stays empty after Cancel", async () => {
  const { change } = await show({ defaultValue: "" });
  await open();
  await expect.element(dialog.getByText("None")).toBeVisible();
  const [s, v] = ["Saturation", "Lightness"].map((name) => Number((number(name).element() as HTMLInputElement).value));
  expect(Math.min(s!, v!, 100 - v!)).toBeGreaterThan(20);
  await press(cancel);
  await expect.element(marker).toHaveValue("");
  expect(change).not.toHaveBeenCalled();
});

test("unfinished text waits behind the dialog, which starts from the last color", async () => {
  const { change } = await show();
  await userEvent.fill(marker, "#12");
  change.mockClear();
  await press(opener);
  await expect.element(hex).toHaveValue("#225588");
  await userEvent.keyboard("{Escape}");
  await expect.element(marker).toHaveFocus();
  await expect.element(marker).toHaveValue("#12");
  expect(change).not.toHaveBeenCalled();
  // As for any other way out of the field.
  await userEvent.keyboard("{Escape}{Tab}");
  await expect.element(marker).toHaveValue("#225588");
});

test("an owner can refuse the color, and one that owns the picker is asked to close it", async () => {
  const requests: unknown[] = [];
  await render(
    <ColorInput
      label="Marker"
      value="#225588"
      onChange={(next) => requests.push(next)}
      dropdownOpened
      onDropdownChange={(next) => requests.push(next)}
    />,
  );
  await press(opener);
  await expect.element(area).toHaveFocus();
  // The picker would lie above the dialog, so it hides although its owner did not close it.
  await expect.element(opener).not.toBeInTheDocument();
  await userEvent.fill(hex, "#ffffff");
  expect(requests).not.toContain(true);
  expect(requests).toContain(false);
  await press(use);
  await expect.element(marker).toHaveValue("#225588");
  expect(requests.filter((request) => typeof request === "string")).toEqual(["#ffffff"]);
  await expect.element(opener).toBeVisible();
});

test("a controlled field shows the color that its owner accepts", async () => {
  function Owned() {
    const [color, setColor] = useState("#225588");
    return <ColorInput label="Marker" value={color} onChange={(next) => setColor(next.toUpperCase())} />;
  }
  await render(<Owned />);
  await open();
  await userEvent.fill(hex, "#aabbcc");
  await press(use);
  await expect.element(marker).toHaveValue("#AABBCC");
});

const without = {
  "is turned off": { withPickerDialog: false },
  "has no picker": { withPicker: false, swatches: ["#c0392b"] },
} satisfies Record<string, ColorInputProps>;
for (const [name, props] of Object.entries(without))
  test(`a field whose dialog ${name} opens without the button`, async () => {
    await show({ swatches: ["#c0392b"], ...props });
    focus(marker);
    await expect.element(page.getByRole("button", { name: "#c0392b" })).toBeVisible();
    await expect.element(opener).not.toBeInTheDocument();
  });
test("a field that becomes read-only closes its dialog for good", async () => {
  const at = (readOnly: boolean) => <ColorInput label="Marker" defaultValue="#225588" readOnly={readOnly} />;
  const { rerender } = await render(at(false));
  await open();
  await rerender(at(true));
  await expect.element(dialog).not.toBeInTheDocument();
  await rerender(at(false));
  await expect.element(dialog).not.toBeInTheDocument();
  await expect.element(marker).toHaveValue("#225588");
});
test("a field without typing still takes a color from the dialog", async () => {
  const { change } = await show({ disallowInput: true });
  await open();
  await userEvent.fill(number("Blue"), "0");
  await press(use);
  expect(change.mock.calls).toEqual([["#225500"]]);
});

test("swatches set the whole color, and the chosen one is marked", async () => {
  await show({ format: "hexa", defaultValue: "#22558880", swatches: ["#c0392b", "#22558880", "tomato"] });
  await open();
  const swatches = dialog.getByRole("group", { name: "Swatches" }).getByRole("button");
  // The dialog has no numbers for a name that only the browser knows.
  await expect.element(swatches).toHaveLength(2);
  await expect.element(swatches.nth(1)).toHaveAttribute("aria-pressed", "true");
  await press(swatches.first());
  await expect.element(swatches.first()).toHaveAttribute("aria-pressed", "true");
  await expect.element(number("Opacity")).toHaveValue("100");
  await expect.element(hex).toHaveValue("#c0392b");
});

test("Escape closes the dialog before the one around its field", async () => {
  await render(
    <Modal title="Edit station" defaultOpened>
      <ColorInput label="Marker" defaultValue="#225588" />
    </Modal>,
  );
  await open();
  await userEvent.keyboard("{Escape}");
  await expect.element(dialog).not.toBeInTheDocument();
  await expect.element(marker).toHaveFocus();
  await expect.element(page.getByRole("dialog", { name: "Edit station" })).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
});

test("numbers appear and are read in the digits of the language", async () => {
  const { change } = await show({}, { locale: "ar-EG", direction: "rtl" });
  await open();
  expect(numbers()).toBe("٣٤ ٨٥ ١٣٦ ٢١٠ ٦٠ ٣٣");
  await expect.element(hue).toHaveAttribute("aria-valuetext", expect.stringContaining("٢١٠"));
  await userEvent.fill(number("Red"), "٢٠٠");
  await expect.element(hex).toHaveValue("#c85588");
  await userEvent.fill(number("Green"), "20");
  await expect.element(hex).toHaveValue("#c81488");
  // The colors lie as in the small picker, so an arrow moves the thumb where it points.
  focus(hue);
  await userEvent.keyboard("{Home}{ArrowRight}");
  await expect.element(number("Hue")).toHaveValue("١");
  await press(use);
  expect(change.mock.calls[0]![0]).toMatch(/^#[0-9a-f]{6}$/);
});

for (const width of [320, 523, 1100])
  test(`the dialog keeps its columns at ${width}px`, async () => {
    const { innerWidth, innerHeight } = window;
    await page.viewport(width, 800);
    await show({ format: "hexa", defaultValue: "#22558880" });
    await open();
    const box = (node: Element) => node.getBoundingClientRect();
    const field = (name: string) => box(number(name).element());
    const columns = [
      ["Red", "Hue"],
      ["Green", "Saturation"],
      ["Blue", "Lightness", "Opacity"],
    ];
    for (const names of columns) expect(new Set(names.map((name) => Math.round(field(name).left))).size).toBe(1);
    const content = dialog.element();
    expect(content.scrollWidth).toBe(content.clientWidth);
    const beside = box(area.element()).right < field("Red").left;
    expect(beside).toBe(width > 320);
    // Both columns end at the same height.
    const last = box(dialog.getByRole("slider", { name: "Opacity" }).element());
    if (beside) expect(last.bottom).toBeCloseTo(field("Opacity").bottom, 0);
    await page.viewport(innerWidth, innerHeight);
  });
