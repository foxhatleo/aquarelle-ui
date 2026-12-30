import { afterEach, expect, test } from "vitest";
import { commands, page, userEvent } from "vitest/browser";

import { NotificationQueue } from "../src/feedback/index.js";
import { XBold } from "../src/icons/phosphor.js";
import {
  ActionIcon,
  Alert,
  Button,
  CloseButton,
  Drawer,
  FileInput,
  Group,
  Modal,
  PasswordInput,
  Select,
  TextInput,
} from "../src/index.js";
import { applyMedia } from "./media.js";
import { render } from "./render.js";

const sizes = ["xs", "sm", "md", "lg", "xl"] as const;
const box = (element: Element) => element.getBoundingClientRect();
const named = (name: string) => page.getByRole("button", { name, exact: true }).element();
const glyph = (element: Element) => box(element.querySelector("svg")!).width;
const slow = { timeout: 30_000 };
afterEach(() => commands.parkPointer());

test("an ActionIcon is as high as a Button of the same size, also on touch", async () => {
  await render(
    <>
      {[undefined, ...sizes].map((size) => (
        <Group key={size ?? "default"}>
          <Button {...(size && { size })}>Save</Button>
          <ActionIcon {...(size && { size })} aria-label="Add" />
          <ActionIcon size={`input-${size ?? "sm"}`} aria-label="Add" />
          <CloseButton {...(size && { size })} />
        </Group>
      ))}
    </>,
  );
  const heights = () => Array.from(document.querySelectorAll("button"), (button) => box(button).height);
  const four = (...rows: number[]) => rows.flatMap((height) => [height, height, height, height]);
  expect(heights()).toEqual(four(36, 28, 36, 44, 48, 56));
  applyMedia(/pointer: coarse/, "");
  expect(heights()).toEqual(four(44, 44, 44, 44, 48, 56));
  for (const button of document.querySelectorAll(".aq-action")) expect(box(button).width).toBe(box(button).height);
});

test("an icon without a size of its own fits its button", async () => {
  await render(
    <>
      {sizes.map((size) => (
        <ActionIcon key={size} size={size} aria-label={size}>
          <XBold />
        </ActionIcon>
      ))}
      <ActionIcon size="xs" className="aq-flush" aria-label="line">
        <XBold />
      </ActionIcon>
      <ActionIcon size={64} aria-label="own">
        <XBold />
      </ActionIcon>
    </>,
  );
  expect(sizes.map((size) => glyph(named(size)))).toEqual([16, 18, 20, 21, 23]);
  expect([box(named("line")).height, glyph(named("line"))]).toEqual([24, 16]);
  expect(glyph(named("own"))).toBe(25);
  applyMedia(/pointer: coarse/, "");
  expect(sizes.map((size) => glyph(named(size)))).toEqual([20, 20, 20, 21, 23]);
  expect([box(named("line")).height, glyph(named("line"))]).toEqual([24, 16]);
});

interface Case {
  size?: number | (typeof sizes)[number];
  radius?: "xl";
  disabled?: true;
  className?: string;
}
const looks = [
  "width",
  "height",
  "color",
  "backgroundColor",
  "borderRadius",
  "borderTopWidth",
  "opacity",
  "cursor",
  "outlineStyle",
  "outlineColor",
  "outlineWidth",
  "outlineOffset",
] as const;
function look(button: Element) {
  const style = getComputedStyle(button);
  const [outer, icon] = [box(button), box(button.querySelector("svg")!)];
  return {
    ...(Object.fromEntries(looks.map((name) => [name, style[name]])) as Record<(typeof looks)[number], string>),
    drawing: button.querySelector("path")!.getAttribute("d"),
    icon: [icon.width, icon.height, icon.left - outer.left, icon.top - outer.top],
  };
}

for (const appearance of ["light", "dark"] as const)
  test(`${appearance} a CloseButton looks like a subtle neutral ActionIcon`, slow, async () => {
    const cases: [string, Case][] = [
      ["plain", {}],
      ...sizes.map((size): [string, Case] => [size, { size }]),
      ["number", { size: 40 }],
      ["round", { radius: "xl" }],
      ["off", { disabled: true }],
      ["line", { size: "xs", className: "aq-flush" }],
    ];
    await render(
      cases.map(([name, props]) => (
        <Group key={name}>
          <CloseButton {...props} aria-label={name + " cross"} />
          <ActionIcon variant="subtle" color="neutral" {...props} aria-label={name + " action"}>
            <XBold />
          </ActionIcon>
        </Group>
      )),
      { appearance },
    );
    const compare = (name: string, state: string, cross: ReturnType<typeof look>) =>
      expect.soft(cross, `${name} ${state}`).toEqual(look(named(name + " action")));
    for (const [name] of cases) {
      const [cross, action] = [named(name + " cross"), named(name + " action")];
      compare(name, "at rest", look(cross));
      const rest = getComputedStyle(cross).backgroundColor;
      await userEvent.hover(cross, { force: true });
      const hovered = look(cross);
      await userEvent.hover(action, { force: true });
      compare(name, "hovered", hovered);
      if (name !== "off") expect.soft(hovered.backgroundColor, name).not.toBe(rest);
    }
    await commands.parkPointer();
    // The last input was a key, so focus from code shows the ring.
    await userEvent.keyboard("{Shift}");
    const [cross, action] = [named("plain cross"), named("plain action")] as HTMLElement[];
    cross!.focus({ focusVisible: true } as FocusOptions);
    const focused = look(cross!);
    expect(focused.outlineStyle).toBe("solid");
    action!.focus({ focusVisible: true } as FocusOptions);
    compare("plain", "focused", focused);
    action!.blur();
    applyMedia(/pointer: coarse/, "");
    for (const [name] of cases) compare(name, "on touch", look(named(name + " cross")));
  });

test("the crosses that Mantine draws are the same icon in the same color", slow, async () => {
  await render(
    <>
      <CloseButton />
      <Alert title="Rows need a date" withCloseButton closeButtonLabel="Alert" color="warning" />
      <FileInput
        label="Notes"
        clearable
        defaultValue={new File([], "notes.txt")}
        clearButtonProps={{ "aria-label": "File" }}
      />
      <NotificationQueue defaultItems={[{ id: "a", message: "Saved", tone: "success" }]} />
      <Select
        label="Pier"
        data={["North"]}
        defaultValue="North"
        clearable
        clearButtonProps={{ "aria-label": "Select" }}
      />
      <Modal opened onClose={() => {}} title="Rename" closeButtonProps={{ "aria-label": "Modal" }} />
      <Drawer opened onClose={() => {}} title="Details" closeButtonProps={{ "aria-label": "Drawer" }} />
    </>,
  );
  const find = (name: string) => document.querySelector(`[aria-label="${name}"]`)!;
  const { drawing, color } = look(find("Close"));
  for (const [name, height, icon] of [
    ["Alert", 28, 16],
    ["File", 28, 16],
    ["Dismiss Saved", 28, 16],
    ["Select", 22, 16],
    ["Modal", 28, 16],
    ["Drawer", 28, 16],
  ] as const) {
    const cross = look(find(name));
    expect.soft([cross.drawing, cross.color], name).toEqual([drawing, color]);
    expect.soft([box(find(name)).height, glyph(find(name))], name).toEqual([height, icon]);
  }
});

test("on touch a cross grows like an icon button, but the one of an alert keeps its size", async () => {
  await render(
    <>
      <CloseButton />
      <CloseButton variant="transparent" aria-label="Transparent" />
      <Alert title="Rows need a date" withCloseButton closeButtonLabel="Alert" />
    </>,
  );
  applyMedia(/pointer: coarse/, "");
  expect(["Close", "Transparent", "Alert"].map((name) => box(named(name)).height)).toEqual([44, 44, 28]);
  const area = getComputedStyle(named("Alert"), "::before");
  expect([area.width, area.height]).toEqual(["44px", "44px"]);
});

test("a cross that is part of a control or a message answers the pointer", slow, async () => {
  const fill = (element: Element) => getComputedStyle(element).backgroundColor;
  await render(
    <>
      {(["light", "filled"] as const).map((variant) => (
        <Alert key={variant} title="Rows need a date" withCloseButton closeButtonLabel={variant} variant={variant} />
      ))}
      <Select
        aria-label="Pier"
        data={["North"]}
        defaultValue="North"
        clearable
        clearButtonProps={{ "aria-label": "clear" }}
      />
    </>,
  );
  for (const name of ["light", "filled", "clear"]) {
    const cross = document.querySelector(`[aria-label="${name}"]`)!;
    const rest = fill(cross);
    await userEvent.hover(cross);
    await expect.poll(() => fill(cross), { message: name }).not.toBe(rest);
  }
});

test("a button inside a field leaves room for its edge", async () => {
  await render(
    <>
      {sizes.map((size) => (
        <TextInput
          key={size}
          size={size}
          aria-label={size}
          rightSection={
            <ActionIcon size={size} variant="subtle" aria-label={"Search " + size}>
              <XBold />
            </ActionIcon>
          }
        />
      ))}
      <PasswordInput aria-label="Password" visibilityToggleButtonProps={{ "aria-label": "Show" }} />
    </>,
  );
  const [password, eye] = [box(document.querySelector(".mantine-PasswordInput-input")!), box(named("Show"))];
  expect(eye.top - password.top).toBeGreaterThanOrEqual(4);
  expect(password.bottom - eye.bottom).toBeGreaterThanOrEqual(4);
  for (const size of sizes) {
    const field = box(document.querySelector(`input[aria-label="${size}"]`)!);
    const action = box(named("Search " + size));
    expect.soft(field.height - action.height, size).toBe(8);
    expect.soft(action.top - field.top, size).toBeCloseTo(4, 0);
  }
  applyMedia(/pointer: coarse/, "");
  for (const size of ["xs", "sm", "md"]) expect.soft(box(named("Search " + size)).height, size).toBe(42);
});
