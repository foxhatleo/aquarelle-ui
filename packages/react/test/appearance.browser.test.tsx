import { useLayoutEffect, useState } from "react";
import { afterEach, expect, onTestFinished, test, vi } from "vitest";

import { useAquarelle, type Appearance } from "../src/index.js";
import { render, serve } from "./render.js";

const key = "aquarelle-appearance";
const attribute = "data-mantine-color-scheme";
const html = document.documentElement;
const scheme = () => html.getAttribute(attribute);
const storage = localStorage;
afterEach(() => storage.clear());

/** Let the page believe that the system prefers a dark scheme. */
function darkSystem() {
  const native = window.matchMedia.bind(window);
  const spy = vi.spyOn(window, "matchMedia").mockImplementation((query) => {
    const list = native(query);
    if (query.includes("color-scheme")) Object.defineProperty(list, "matches", { value: query.includes("dark") });
    return list;
  });
  onTestFinished(() => spy.mockRestore());
}

let actions: ReturnType<typeof useAquarelle>;
function Reader() {
  const current = useAquarelle();
  useLayoutEffect(() => {
    actions = current;
  });
  return <output>{current.appearance}</output>;
}
const reported = () => document.querySelector("output")!.textContent;

for (const { appearance, saved, dark, expected } of [
  { appearance: "light", saved: "dark", dark: false, expected: "light" },
  { appearance: "light", dark: true, expected: "light" },
  { appearance: "dark", dark: false, expected: "dark" },
  { appearance: "system", saved: "light", dark: true, expected: "dark" },
] as const) {
  test(`hydration keeps a controlled ${appearance} page, whatever is saved or preferred (${saved ?? "nothing"}, ${dark})`, async () => {
    if (saved) localStorage.setItem(key, saved);
    if (dark) darkSystem();
    // The bootstrap script has already set the right scheme.
    html.setAttribute(attribute, expected);
    const { hydrate } = await serve(<Reader />, { appearance, onAppearanceChange: () => {} });
    const written: string[] = [];
    // An observer reads the attribute after several writes and would miss the first.
    const spy = vi.spyOn(html, "setAttribute").mockImplementation((name, value) => {
      if (name === attribute) written.push(value);
      Element.prototype.setAttribute.call(html, name, value);
    });
    onTestFinished(() => spy.mockRestore());
    const problems = await hydrate();
    expect(new Set(written)).toEqual(new Set([expected]));
    expect(reported()).toBe(appearance);
    expect(problems()).toEqual([]);
  });
}

for (const [cleared, event] of [
  ["a reset", { key, oldValue: "dark", newValue: null }],
  ["clearing all storage", { key: null }],
] as const) {
  test(`${cleared} in another tab returns this one to the default`, async () => {
    localStorage.setItem(key, "dark");
    await render(<Reader />, { defaultAppearance: "light" });
    expect([scheme(), reported()]).toEqual(["dark", "dark"]);
    localStorage.clear();
    window.dispatchEvent(new StorageEvent("storage", { ...event, storageArea: localStorage }));
    await expect.poll(() => [scheme(), reported()]).toEqual(["light", "light"]);
    window.dispatchEvent(new StorageEvent("storage", { key, newValue: "dark", storageArea: localStorage }));
    await expect.poll(() => [scheme(), reported()]).toEqual(["dark", "dark"]);
    // Neither another key nor another kind of storage says anything about the appearance.
    window.dispatchEvent(new StorageEvent("storage", { key: "draft", newValue: null, storageArea: localStorage }));
    window.dispatchEvent(new StorageEvent("storage", { key, newValue: null, storageArea: sessionStorage }));
    await new Promise(requestAnimationFrame);
    expect([scheme(), reported()]).toEqual(["dark", "dark"]);
  });
}

test("a reset in another tab returns this one to the current default, not the first", async () => {
  localStorage.setItem(key, "light");
  const { rerender } = await render(<Reader />, { defaultAppearance: "light" });
  await rerender(<Reader />, { defaultAppearance: "dark" });
  expect(scheme()).toBe("light");
  localStorage.clear();
  window.dispatchEvent(new StorageEvent("storage", { key, newValue: null, storageArea: localStorage }));
  await expect.poll(() => [scheme(), reported()]).toEqual(["dark", "dark"]);
});

test("a reset reports the change when the browser blocks storage", async () => {
  const onAppearanceChange = vi.fn<(next: Appearance) => void>();
  await render(<Reader />, { defaultAppearance: "light", onAppearanceChange });
  const blocked = vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
    throw new DOMException("The operation is insecure.", "SecurityError");
  });
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  onTestFinished(() => {
    blocked.mockRestore();
    warn.mockRestore();
  });
  actions.setAppearance("dark");
  await expect.poll(reported).toBe("dark");
  expect(() => actions.resetAppearance()).not.toThrow();
  await expect.poll(reported).toBe("light");
  expect(scheme()).toBe("light");
  expect(onAppearanceChange.mock.calls).toEqual([["dark"], ["light"]]);
});

test("the setters keep their identity, so an effect that depends on them does not run again", async () => {
  const seen = new Set<unknown>();
  let runs = 0;
  let refresh = () => {};
  function Sync({ to }: { to: Appearance }) {
    const { setAppearance, resetAppearance } = useAquarelle();
    const [, count] = useState(0);
    seen.add(setAppearance).add(resetAppearance);
    useLayoutEffect(() => {
      refresh = () => count((n) => n + 1);
    }, []);
    useLayoutEffect(() => {
      runs++;
      setAppearance(to);
    }, [to, setAppearance]);
    return null;
  }
  const { rerender } = await render(<Sync to="dark" />);
  await expect.poll(scheme).toBe("dark");
  const muted = () => document.querySelector("[data-mantine-disable-transition]");
  await expect.poll(muted).toBeNull();
  const [functions, before] = [seen.size, runs];
  // New options give the provider's context a new value too.
  await rerender(<Sync to="dark" />, { defaultAppearance: "light", onAppearanceChange: () => {} });
  refresh();
  await new Promise(requestAnimationFrame);
  expect([seen.size, runs]).toEqual([functions, before]);
  expect(muted()).toBeNull();
  await rerender(<Sync to="light" />);
  expect([scheme(), runs]).toEqual(["light", before + 1]);
});

test("a choice that matches the default is still saved, and a setter uses the latest options", async () => {
  const [first, second] = [vi.fn<(next: Appearance) => void>(), vi.fn<(next: Appearance) => void>()];
  const { rerender } = await render(<Reader />, { defaultAppearance: "light", onAppearanceChange: first });
  const { setAppearance, resetAppearance } = actions;
  await rerender(<Reader />, { defaultAppearance: "dark", onAppearanceChange: second });
  setAppearance("dark");
  expect(localStorage.getItem(key)).toBe("dark");
  resetAppearance();
  expect(localStorage.getItem(key)).toBeNull();
  expect(first).not.toHaveBeenCalled();
  expect(second.mock.calls).toEqual([["dark"], ["dark"]]);
});
