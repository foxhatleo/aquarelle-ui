import { readFileSync } from "node:fs";

import { type ComponentProps, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";

import { AppearanceScript, appearanceScript } from "../src/ssr.js";

type Reader = { saved?: string; system?: "light" | "dark"; blocked?: boolean };
/** Run the script as a page would before its first paint, and return the scheme that it sets. */
function run(source: string, { saved, system = "light", blocked = false }: Reader) {
  const set: string[] = [];
  const document = { documentElement: { setAttribute: (name: string, value: string) => set.push(name, value) } };
  const localStorage = {
    getItem: (key: string) => {
      if (blocked) throw new DOMException("The operation is insecure.", "SecurityError");
      return key === "aquarelle-appearance" ? (saved ?? null) : null;
    },
  };
  const matchMedia = () => ({ matches: system === "dark" });
  new Function("document", "window", "matchMedia", source)(document, { localStorage, matchMedia }, matchMedia);
  expect(set).toEqual(["data-mantine-color-scheme", expect.any(String)]);
  return set[1];
}
function firstPaint(props: ComponentProps<typeof AppearanceScript>, reader: Reader) {
  const markup = renderToStaticMarkup(createElement(AppearanceScript, props));
  const source = /^<script[^>]*>([\s\S]*)<\/script>$/.exec(markup)![1]!;
  const { nonce: _, ...choice } = props;
  expect(source).toBe(appearanceScript(choice));
  return run(source, reader);
}

test("a default appearance applies until the reader has saved a choice", () => {
  expect(firstPaint({ defaultAppearance: "dark" }, {})).toBe("dark");
  expect(firstPaint({ defaultAppearance: "dark" }, { saved: "light" })).toBe("light");
  expect(firstPaint({ defaultAppearance: "dark" }, { saved: "auto" })).toBe("light");
  expect(firstPaint({}, { system: "dark" })).toBe("dark");
});

test("a controlled appearance ignores a saved choice", () => {
  expect(firstPaint({ appearance: "dark" }, { saved: "light" })).toBe("dark");
  expect(firstPaint({ appearance: "light" }, { saved: "dark", system: "dark" })).toBe("light");
  expect(firstPaint({ appearance: "system" }, { saved: "light", system: "dark" })).toBe("dark");
});

test("every appearance script carries the nonce", () => {
  for (const props of [{ defaultAppearance: "dark" }, { appearance: "dark" }, { appearance: "system" }] as const)
    expect(renderToStaticMarkup(createElement(AppearanceScript, { ...props, nonce: "r4nd" }))).toContain(
      'nonce="r4nd"',
    );
});

test("a browser that blocks storage still gets the default or the system's scheme", () => {
  expect(firstPaint({}, { blocked: true, system: "dark" })).toBe("dark");
  expect(firstPaint({}, { blocked: true })).toBe("light");
  expect(firstPaint({ defaultAppearance: "dark" }, { blocked: true })).toBe("dark");
});

test("an unknown value follows the system and never becomes part of the script", () => {
  const unknown = "');alert(1)//" as "dark";
  for (const props of [{ defaultAppearance: unknown }, { appearance: unknown }]) {
    expect(appearanceScript(props)).not.toContain("alert");
    expect(run(appearanceScript(props), { system: "dark" })).toBe("dark");
  }
  expect(run(appearanceScript(), { saved: "sepia", system: "dark" })).toBe("dark");
});

// The formatter lays out inline scripts, so compare what the copies do rather than their text.
for (const file of ["docs/INTEGRATION.md", "fixtures/vite/index.html"]) {
  test(`${file} has a working copy of the default script`, () => {
    const [, ...others] = readFileSync(file, "utf8").split("<script>");
    expect(others).toHaveLength(1);
    const copy = others[0]!.split("</script>")[0]!;
    for (const saved of [undefined, "light", "dark", "auto", "sepia"])
      for (const system of ["light", "dark"] as const)
        for (const blocked of [false, true]) {
          const reader = { system, blocked, ...(saved && { saved }) };
          expect(run(copy, reader)).toBe(run(appearanceScript(), reader));
        }
  });
}
