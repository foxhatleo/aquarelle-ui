import { useState } from "react";
import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

import { DataTable, useLatestQuery, type LatestQueryState } from "../src/data/index.js";
import { render, serve } from "./render.js";

const button = (name: string) => page.getByRole("button", { name, exact: true });
async function press(name: string) {
  button(name).element().focus();
  await userEvent.keyboard("{Enter}");
}
type Load = (key: string, signal: AbortSignal) => Promise<string>;
interface ReadingProps {
  load: Load;
  /** The key the server answered. */
  answered?: string;
  onState?: (state: LatestQueryState<string>) => void;
}
function Reading({ load, answered = "June", onState }: ReadingProps) {
  const [month, choose] = useState("June");
  const { retry, ...state } = useLatestQuery(month, (signal) => load(month, signal), {
    initial: { key: answered, data: answered + " from the server" },
  });
  onState?.(state);
  return (
    <>
      <output>{state.status === "ready" ? state.data : state.status}</output>
      <button onClick={() => choose(month === "June" ? "July" : "June")}>Next month</button>
      <button onClick={retry}>Reload</button>
    </>
  );
}

test("a result from the server shows at once and is not requested again", async () => {
  const load = vi.fn<Load>(async (key) => key + " from the browser");
  const { container, hydrate } = await serve(<Reading load={load} />);
  const shown = () => container.querySelector("output")!.textContent;
  expect(shown()).toBe("June from the server");
  const problems = await hydrate();
  expect(shown()).toBe("June from the server");
  expect(load).not.toHaveBeenCalled();
  await press("Next month");
  await vi.waitFor(() => expect(shown()).toBe("July from the browser"));
  expect(load).toHaveBeenCalledOnce();
  // The first key is no longer answered by old data.
  await press("Next month");
  await vi.waitFor(() => expect(shown()).toBe("June from the browser"));
  expect(load).toHaveBeenCalledTimes(2);
  expect(problems()).toEqual([]);
});

test("a retry asks once even when the server has answered", async () => {
  const load = vi.fn<Load>(async (key) => key + " from the browser");
  const { container } = await render(<Reading load={load} />);
  expect(load).not.toHaveBeenCalled();
  await press("Reload");
  await vi.waitFor(() => expect(container.querySelector("output")).toHaveTextContent("June from the browser"));
  expect(load).toHaveBeenCalledOnce();
});

test("a result for another key is only the previous one", async () => {
  const states: LatestQueryState<string>[] = [];
  const load = vi.fn<Load>(async (key) => key + " from the browser");
  const { container } = await render(<Reading load={load} answered="May" onState={(state) => states.push(state)} />);
  expect(states[0]).toEqual({ status: "pending", previous: "May from the server" });
  await vi.waitFor(() => expect(container.querySelector("output")).toHaveTextContent("June from the browser"));
  expect(load).toHaveBeenCalled();
});

test("a remote table is served with its rows", async () => {
  const load = vi.fn<() => Promise<{ rows: string[]; total: number }>>(() => new Promise(() => {}));
  function Stations() {
    const remote = useLatestQuery("page 1", load, {
      initial: { key: "page 1", data: { rows: ["North Jetty"], total: 1 } },
    });
    return (
      <DataTable
        caption="Stations"
        columns={[{ id: "name", label: "Station", value: (name) => name }]}
        getId={(name) => name}
        pending={remote.status === "pending"}
        result={remote.status === "ready" ? remote.data : { rows: [] }}
      />
    );
  }
  const { container, hydrate } = await serve(<Stations />);
  expect(container.querySelector("tbody")).toHaveTextContent("North Jetty");
  const problems = await hydrate();
  await expect.element(page.getByRole("rowheader", { name: "North Jetty" })).toBeVisible();
  expect(load).not.toHaveBeenCalled();
  expect(problems()).toEqual([]);
});
