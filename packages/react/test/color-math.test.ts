import { convertHsvaTo, parseColor } from "@mantine/core";
import { expect, test } from "vitest";

import {
  hslOf,
  read,
  readNumber,
  rgbOf,
  withHsl,
  withHsv,
  withRgb,
  write,
  type Color,
} from "../src/state/color-math.js";

const formats = ["hex", "hexa", "rgb", "rgba", "hsl", "hsla"] as const;
const steps = [0, 1, 17, 34, 85, 127, 128, 136, 200, 254, 255];
const hex = (...channels: number[]) => "#" + channels.map((n) => n.toString(16).padStart(2, "0")).join("");
const samples = steps.flatMap((r) => steps.flatMap((g) => steps.map((b) => ({ r, g, b }))));
const blue = read("#225588")!;

test("a color keeps its text in every format", () => {
  for (const { r, g, b } of samples) {
    const text = hex(r, g, b);
    const color = read(text)!;
    expect(rgbOf(color)).toEqual({ r, g, b });
    for (const format of formats) expect(write(format, color)).toBe(convertHsvaTo(format, parseColor(text)));
    expect(write("hexa", read(text + "80")!)).toBe(text + "80");
  }
  for (const text of ["hsl(210, 60%, 33%)", "hsl(360, 100%, 50%)", "hsl(17, 3%, 98%)", "hsl(0, 0%, 100%)"])
    expect(write("hsl", read(text)!)).toBe(text);
  expect(write("rgba", read("rgba(34, 85, 136, 0.35)")!)).toBe("rgba(34, 85, 136, 0.35)");
});

test("text that is not a color yet is told apart from black", () => {
  for (const text of ["", "#12", "#12345", "red", "rgb(1, 2"]) expect(read(text)).toBeUndefined();
  expect(write("hex", read(" #000 ")!)).toBe("#000000");
  // Numbers beyond the range stop at its end.
  expect(write("rgb", read("rgb(300, 0, 0)")!)).toBe("rgb(255, 0, 0)");
});

test("each number that is set stays as it is, and so do the ones beside it", () => {
  for (const { r, g, b } of samples) {
    const color = withRgb(blue, { r, g, b });
    expect(rgbOf(color)).toEqual({ r, g, b });
    expect(rgbOf(withRgb(color, { g: 99 }))).toEqual({ r, g: 99, b });
  }
  for (let h = 0; h <= 360; h += 15)
    for (let s = 0; s <= 100; s += 5)
      for (let l = 0; l <= 100; l += 5) {
        const color = withHsl(withHsl(withHsl(blue, { h }), { s }), { l });
        expect(hslOf(color)).toEqual({ h, s, l });
        expect(color.saturation).toBeGreaterThanOrEqual(0);
        expect(color.value).toBeLessThanOrEqual(100 + 1e-9);
      }
});

test("setting the numbers on screen again and again does not move the color", () => {
  let color = read("#7a3b91")!;
  for (let i = 0; i < 50; i++) color = withHsl(withRgb(color, rgbOf(color)), {});
  expect(write("hex", color)).toBe("#7a3b91");
});

const detours: Record<string, (color: Color) => Color> = {
  "black by its lightness": (c) => withHsl(c, { l: 0 }),
  "white by its lightness": (c) => withHsl(c, { l: 100 }),
  "black at the lower edge of the area": (c) => withHsv(c, { value: 0 }),
  "black by its channels": (c) => withRgb(c, { r: 0, g: 0, b: 0 }),
  "white by its channels": (c) => withRgb(c, { r: 255, g: 255, b: 255 }),
};
for (const [name, detour] of Object.entries(detours))
  test(`hue and saturation survive ${name}`, () => {
    const passed = detour(blue);
    expect(hslOf(passed)).toMatchObject({ h: 210, s: 60 });
    expect(write("hex", withHsl(passed, { l: hslOf(blue).l }))).toBe("#225487");
  });
test("the hue survives gray", () => {
  const gray = withRgb(blue, { r: 90, g: 90, b: 90 });
  expect(hslOf(gray)).toEqual({ h: 210, s: 0, l: 35 });
  expect(hslOf(withHsl(gray, { s: 60 }))).toEqual({ h: 210, s: 60, l: 35 });
  expect(hslOf(withHsl(withHsl(blue, { s: 0 }), { s: 60 })).h).toBe(210);
  // The hue of a new color counts as soon as it has one.
  expect(hslOf(withRgb(gray, { r: 200 })).h).toBe(0);
});

test("numbers are read in the digits of any language, with or without their unit", () => {
  const texts = { "128": 128, "١٢٨": 128, "۱۲۸": 128, "१२८": 128, "１２８": 128, "60 %": 60, "٦٠٪": 60, "210°": 210 };
  for (const [text, number] of Object.entries(texts)) expect(readNumber(text), text).toBe(number);
  expect([readNumber("12.5"), readNumber("12,5"), readNumber("-3"), readNumber("7.")]).toEqual([12.5, 12.5, -3, 7]);
  for (const text of ["", "-", "%", "1e3", "12a", "1 2.3.4"]) expect(readNumber(text), text).toBeUndefined();
});
