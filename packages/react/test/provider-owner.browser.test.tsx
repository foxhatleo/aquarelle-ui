import { useLayoutEffect } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { useAquarelle } from "../src/index.js";
import { render } from "./render.js";

const html = document.documentElement;
const state = () => [html.getAttribute("data-mantine-color-scheme"), html.getAttribute("dir")];
let log: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  log = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  log.mockRestore();
  localStorage.clear();
});

let choose: ReturnType<typeof useAquarelle>["setAppearance"];
function Choice() {
  const { setAppearance } = useAquarelle();
  useLayoutEffect(() => {
    choose = setAppearance;
  }, [setAppearance]);
  return null;
}

test("one provider at a time says nothing, also in StrictMode", async () => {
  const first = await render("Harbour");
  await first.unmount();
  await render("Archive", { appearance: "dark" });
  expect(log).not.toHaveBeenCalled();
});

test("a second provider is reported, and the first gets its page back when it leaves", async () => {
  await render(<Choice />, { defaultAppearance: "light", direction: "ltr" });
  // What the reader chose, not what the provider started from.
  choose("light");
  const second = await render("Widget", { appearance: "dark", direction: "rtl" });
  expect(state()).toEqual(["dark", "rtl"]);
  await second.unmount();
  expect(state()).toEqual(["light", "ltr"]);
  const third = await render("Widget", { appearance: "dark" });
  await third.unmount();
  expect(state()).toEqual(["light", "ltr"]);
  expect(log.mock.calls).toEqual([[expect.stringContaining("AquarelleProvider")]]);
  expect(log.mock.calls[0]![0]).toContain(".aq-theme");
});

test("a second provider that outlives the first keeps its own scheme", async () => {
  const first = await render("Harbour", { appearance: "light" });
  await render("Widget", { appearance: "dark" });
  await first.unmount();
  expect(state()[0]).toBe("dark");
});

test("the first provider returns to its latest scheme, not the one it had before", async () => {
  await render(<Choice />, { defaultAppearance: "light" });
  const second = await render("Widget", { appearance: "light" });
  choose("dark");
  await second.rerender("Widget", { appearance: "light", accent: "rose" });
  html.setAttribute("data-mantine-color-scheme", "light");
  await second.unmount();
  expect(state()[0]).toBe("dark");
});
