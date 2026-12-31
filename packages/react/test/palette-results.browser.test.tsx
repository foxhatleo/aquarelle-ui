import "../src/workspace/styles.css";
import { useState } from "react";
import { expect, test, vi } from "vitest";
import { commands, page, userEvent } from "vitest/browser";

import { useLatestQuery } from "../src/data/index.js";
import { CommandPalette, type Command } from "../src/workspace/index.js";
import { render } from "./render.js";

const field = page.getByRole("combobox");
const status = page.getByRole("status");
const station = (id: string) => ({ id, label: "Station " + id, run: vi.fn() });
function active() {
  const id = field.element().getAttribute("aria-activedescendant");
  const selected = document.querySelectorAll('[role="option"][aria-selected="true"]');
  expect(selected.length).toBe(id === null ? 0 : 1);
  if (id === null) return null;
  expect(document.getElementById(id)).toBe(selected[0]);
  return selected[0]!.textContent;
}

test("an application can rank field notes by content and replace the query", async () => {
  const first = station("4"),
    second = station("1");
  const show = (query: string) => (
    <CommandPalette defaultOpened query={query} filter={false} commands={[first, second]} />
  );
  const { rerender } = await render(show("estuary"));
  await expect.element(field).toHaveFocus();
  expect(
    page
      .getByRole("option")
      .elements()
      .map((node) => node.textContent),
  ).toEqual([first.label, second.label]);
  await userEvent.keyboard("{ArrowDown}");
  expect(active()).toBe(second.label);
  await rerender(show("河口"));
  expect(active()).toBe(first.label);
  field.element().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, isComposing: true }));
  expect(first.run).not.toHaveBeenCalled();
  await userEvent.keyboard("{Enter}");
  expect(first.run).toHaveBeenCalledTimes(1);
  expect(second.run).not.toHaveBeenCalled();
});

for (const filter of [true, false]) {
  test("initial and arrow highlights follow IDs on refresh with filter=" + filter, async () => {
    const a = station("4"),
      b = station("5"),
      c = station("6"),
      updated = station("5");
    const show = (rows: Command[], pending = false) => (
      <CommandPalette defaultOpened filter={filter} commands={rows} pending={pending} />
    );
    const { rerender } = await render(show([a, b]));
    await expect.element(field).toHaveFocus();
    await rerender(show([c, a, b]));
    expect(active()).toBe(a.label);
    await userEvent.keyboard("{ArrowDown}");
    expect(active()).toBe(b.label);
    await rerender(show([a, b], true));
    expect(active()).toBeNull();
    await expect.element(page.getByRole("listbox")).toHaveAttribute("aria-busy", "true");
    const stale = page.getByRole("option", { name: b.label });
    await expect.element(stale).toHaveAttribute("aria-disabled", "true");
    await userEvent.keyboard("{Enter}");
    stale.element().dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(b.run).not.toHaveBeenCalled();
    await rerender(show([], true));
    await rerender(show([updated, a, c]));
    expect(active()).toBe(b.label);
    await userEvent.keyboard("{Enter}");
    expect(updated.run).toHaveBeenCalledTimes(1);
    expect(b.run).not.toHaveBeenCalled();
  });

  test("removing the highlight requires a new choice with filter=" + filter, async () => {
    const a = station("4"),
      b = station("5");
    const show = (rows: Command[]) => <CommandPalette defaultOpened filter={filter} commands={rows} />;
    const { rerender } = await render(show([a, b]));
    await expect.element(field).toHaveFocus();
    await rerender(show([b]));
    expect(active()).toBeNull();
    await userEvent.keyboard("{Enter}");
    expect(b.run).not.toHaveBeenCalled();
    await rerender(show([]));
    await rerender(show([a, b]));
    expect(active()).toBeNull();
    await userEvent.keyboard("{ArrowUp}");
    expect(active()).toBe(b.label);
    await rerender(show([a]));
    await userEvent.keyboard("{ArrowDown}");
    expect(active()).toBe(a.label);
  });
}

test("a pointer press cannot finish on a different result", async () => {
  const a = station("4"),
    b = station("5");
  const show = (rows: Command[]) => <CommandPalette defaultOpened commands={rows} />;
  const { rerender } = await render(show([a, b]));
  await expect.element(field).toHaveFocus();
  const option = (name: string) => page.getByRole("option", { name });
  option(a.label)
    .element()
    .dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  await rerender(show([b, a]));
  option(b.label)
    .element()
    .dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
  expect(b.run).not.toHaveBeenCalled();
  await userEvent.click(option(a.label));
  expect(a.run).toHaveBeenCalledTimes(1);
});

test("a press interrupted by a refresh expires, and assistive clicks still work", async () => {
  const a = station("4");
  const show = (pending: boolean) => <CommandPalette defaultOpened commands={[a]} pending={pending} />;
  const { rerender } = await render(show(false));
  await expect.element(field).toHaveFocus();
  const option = page.getByRole("option").element();
  option.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  await rerender(show(true));
  await rerender(show(false));
  option.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
  expect(a.run).not.toHaveBeenCalled();
  option.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  expect(a.run).toHaveBeenCalledTimes(1);
});

test("a burst of requests shows the delayed message once and never flashes an empty state", async () => {
  const show = (query: string) => (
    <CommandPalette defaultOpened query={query} pending={query !== ""} commands={[]} labels={{ loading: "検索中" }} />
  );
  const { rerender } = await render(show(""));
  await expect.element(field).toHaveFocus();
  const output = status.element();
  const changes: string[] = [];
  const observer = new MutationObserver(() => changes.push(output.textContent));
  observer.observe(output, { childList: true, subtree: true, characterData: true });
  await rerender(show("a"));
  expect(output.textContent).toBe("");
  changes.length = 0;
  for (const term of ["ab", "abc", "abcd"]) await rerender(show(term));
  await expect.element(status).toHaveTextContent("検索中");
  await rerender(show("abcde"));
  observer.disconnect();
  expect(changes).toEqual(["検索中"]);
});

const failure = "Search failed. Change your query to retry.";
test("pending, failure, empty, successful retry and late failure, keyboard and status", async () => {
  const run = vi.fn();
  const requests = new Map<string, ReturnType<typeof Promise.withResolvers<Command[]>>>();
  function App() {
    const [term, change] = useState("start");
    const result = useLatestQuery(term, async () => {
      const request = Promise.withResolvers<Command[]>();
      requests.set(term, request);
      return request.promise;
    });
    return (
      <CommandPalette
        defaultOpened
        filter={false}
        query={term}
        onQueryChange={change}
        pending={result.status === "pending"}
        commands={result.status === "ready" ? result.data : []}
        labels={result.status === "failed" ? { noMatches: failure } : {}}
      />
    );
  }
  await render(<App />);
  await expect.element(field).toHaveFocus();
  const output = status.element();
  const changes: string[] = [];
  const observer = new MutationObserver(() => changes.push(output.textContent));
  observer.observe(output, { childList: true, subtree: true, characterData: true });
  await expect.element(page.getByText("Loading commands")).toBeVisible();
  requests.get("start")!.reject(new Error("offline"));
  await expect.element(status).toHaveTextContent(failure);
  expect(changes).not.toContain("No matching commands");
  await userEvent.keyboard("{Enter}");
  await expect.element(field).toHaveFocus();
  expect(run).not.toHaveBeenCalled();
  expect(field.element().getAttribute("aria-activedescendant")).toBeNull();
  expect(field.element().getAttribute("aria-expanded")).toBe("false");
  expect(await commands.audit()).toEqual([]);
  await field.fill("empty");
  await expect.poll(() => requests.has("empty")).toBe(true);
  expect(output.textContent).not.toBe(failure);
  requests.get("empty")!.resolve([]);
  await expect.element(status).toHaveTextContent("No matching commands");
  await field.fill("late");
  await expect.poll(() => requests.has("late")).toBe(true);
  await field.fill("estuary");
  await expect.poll(() => requests.has("estuary")).toBe(true);
  requests.get("estuary")!.resolve([{ id: "4", label: "Station 4", run }]);
  await expect.element(page.getByRole("option", { name: "Station 4" })).toBeVisible();
  requests.get("late")!.reject(new Error("stale"));
  await new Promise(requestAnimationFrame);
  expect(output.textContent).toBe("");
  expect(changes.filter((v) => v === failure)).toHaveLength(1);
  observer.disconnect();
  await userEvent.keyboard("{Enter}");
  expect(run).toHaveBeenCalledTimes(1);
});

test("selecting query text leaves the ranked command active for Enter", async () => {
  const a = station("4"),
    b = station("1");
  await render(<CommandPalette defaultOpened defaultQuery="estuary" filter={false} commands={[a, b]} />);
  await expect.element(field).toHaveFocus();
  await userEvent.keyboard("{End}{Shift>}{ArrowUp}{/Shift}");
  expect(active()).toBe(a.label);
  await userEvent.keyboard("{Enter}");
  expect(a.run).toHaveBeenCalledTimes(1);
  expect(b.run).not.toHaveBeenCalled();
});
