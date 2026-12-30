import { expect } from "vitest";
import { userEvent } from "vitest/browser";

import { ActionIcon, Alert, Badge, Button, Menu } from "../src/index.js";
import type { Tone } from "../src/theme/tones.js";
import { instant, render } from "./render.js";

const fills = ["filled", "light", "outline", "subtle", "transparent", "white"] as const;
export const tones = ["success", "warning", "danger", "info", "neutral"] as const satisfies Tone[];
export const schemes = ["light", "dark"] as const;
type Scheme = (typeof schemes)[number];

const canvas = Object.assign(document.createElement("canvas"), { width: 1, height: 1 });
const context = canvas.getContext("2d", { willReadFrequently: true })!;
/** Move the pointer to the corner. It otherwise stays where the last test left it and can hover a new element. */
export const parkPointer = () => userEvent.hover(document.documentElement, { position: { x: 1, y: 1 } });
/** Paint CSS colors over each other and read the result, which also resolves mixes and transparency. */
export function blend(...layers: string[]) {
  context.clearRect(0, 0, 1, 1);
  for (const layer of layers) {
    context.fillStyle = layer;
    context.fillRect(0, 0, 1, 1);
  }
  return Array.from(context.getImageData(0, 0, 1, 1).data.slice(0, 3));
}
function luminance(rgb: number[]) {
  const [r, g, b] = rgb.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}
function ratio(a: number[], b: number[]) {
  const [low, high] = [luminance(a), luminance(b)].toSorted((x, y) => x - y);
  return (high! + 0.05) / (low! + 0.05);
}
export const contrast = (a: string, b: string) => ratio(blend(a), blend(b));
/** Every background from the page up to the element. */
function behind(element: Element | null): string[] {
  if (!element) return ["#ffffff"];
  return [...behind(element.parentElement), getComputedStyle(element).backgroundColor];
}
/** Text contrast at rest, and on the fill that the component keeps for hovering. */
export function measure(element: Element, hover?: string) {
  const { color, opacity } = getComputedStyle(element);
  const surface = blend(...behind(element));
  // Opacity fades the text towards whatever is behind it.
  const alpha = Number(opacity);
  const text = blend(...behind(element), color).map((v, i) => v * alpha + surface[i]! * (1 - alpha));
  const rest = ratio(text, surface);
  if (!hover) return { rest };
  const probe = element.appendChild(document.createElement("i"));
  probe.style.background = `var(${hover})`;
  const over = blend(...behind(element.parentElement), getComputedStyle(probe).backgroundColor);
  probe.remove();
  return { rest, hover: ratio(blend(color), over) };
}
export const all = (selector: string) => Array.from(document.querySelectorAll(selector));
export const one = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
/** Name every combination below its limit. */
export function failures(selector: string, hover?: string, minimum = 4.5) {
  const found = all(selector);
  expect(found.length).toBeGreaterThan(0);
  return found.flatMap((element) =>
    Object.entries(measure(element, hover))
      .filter(([, value]) => value < minimum)
      .map(([state, value]) => `${element.getAttribute("data-case")} ${state} ${value.toFixed(2)}`),
  );
}
export const paint = (value: string, property = "color") => {
  const probe = document.body.appendChild(document.createElement("i"));
  probe.style.setProperty(property, value);
  const result = getComputedStyle(probe).getPropertyValue(property);
  probe.remove();
  return result;
};
/** Resolve a token on the page, so an unknown name cannot pass as inherited text. */
export const token = (name: string) => {
  expect(getComputedStyle(document.documentElement).getPropertyValue(name)).not.toBe("");
  return paint(`var(${name})`);
};
/** Not every component lists every variant, but each of them shows it. */
type Shown<Color> = { color: Color; variant: "light" };
export const pairs = <Color extends string>(colors: readonly Color[]) =>
  colors.flatMap((color) =>
    fills.map((variant) => ({ ...({ color, variant } as unknown as Shown<Color>), name: `${color} ${variant}` })),
  );

/** Show each tone in every variant on the components that resolve it, and check their words at rest and on hover. */
export async function expectReadableLabels(colors: readonly Tone[], appearance: Scheme) {
  await parkPointer();
  await render(
    pairs(colors).map(({ name, ...props }) => (
      <div key={name}>
        <Button {...props} className="button" data-case={`Button ${name}`}>
          Remove
        </Button>
        <ActionIcon {...props} className="action" data-case={`ActionIcon ${name}`} aria-label="Remove">
          x
        </ActionIcon>
        <Badge {...props} className="badge" data-case={`Badge ${name}`}>
          Late
        </Badge>
        <Alert
          {...props}
          title={
            <b className="title" data-case={`Alert title ${name}`}>
              Late
            </b>
          }
          withCloseButton
        >
          <span data-case={`Alert message ${name}`} data-message>
            Two rows have no date.
          </span>
        </Alert>
      </div>
    )),
    { appearance },
  );
  expect.soft(failures(".button", "--button-hover")).toEqual([]);
  expect.soft(failures(".action", "--ai-hover")).toEqual([]);
  expect.soft(failures(".badge")).toEqual([]);
  expect.soft(failures(".title")).toEqual([]);
  expect.soft(failures("[data-message]")).toEqual([]);
}

/** Check the words of colored menu items at rest, on hover and disabled. */
export async function expectReadableMenu(colors: readonly Tone[], appearance: Scheme) {
  await parkPointer();
  await render(
    <Menu defaultOpened {...instant}>
      <Menu.Target>
        <button type="button">Actions</button>
      </Menu.Target>
      <Menu.Dropdown>
        {colors.map((color) => (
          <Menu.Item key={color} color={color} className="item" data-case={color}>
            Remove
          </Menu.Item>
        ))}
        {colors.map((color) => (
          <Menu.Item key={color} color={color} className="off" data-case={color} disabled>
            Remove
          </Menu.Item>
        ))}
      </Menu.Dropdown>
    </Menu>,
    { appearance },
  );
  await expect.poll(() => all(".item").length).toBe(colors.length);
  expect.soft(failures(".item", "--menu-item-hover")).toEqual([]);
  expect.soft(failures(".off", undefined, 3)).toEqual([]);
  const off = new Set(all(".off").map((item) => getComputedStyle(item).color));
  expect([...off]).toEqual([token("--aq-text-disabled")]);
}
