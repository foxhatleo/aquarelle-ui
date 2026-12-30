import { accents, colorVariables } from "@aquarelle-ui/tokens";
import { useLayoutEffect } from "react";
import { afterEach, expect, onTestFinished, test } from "vitest";

import { Alert, Badge, Pagination, SegmentedControl, useAquarelle } from "../src/index.js";
import { failures, measure, pairs, tones } from "./contrast.js";
import { render } from "./render.js";

const html = document.documentElement;
const scheme = () => html.getAttribute("data-mantine-color-scheme");
const colors = (names: readonly string[]) => {
  const style = getComputedStyle(html);
  return Object.fromEntries(names.map((name) => [name, style.getPropertyValue(name).trim()]));
};
/** What the browser does around printing. The dialog or the preview keeps the page between the two events. */
const print = (step: "before" | "after") => window.dispatchEvent(new Event(step + "print"));
/** The engines cannot switch a test page to paper, so let the print style apply on the screen. */
function applyPrintStyle() {
  const sheet = document.querySelector<HTMLStyleElement>('style[media="print"]')!;
  sheet.media = "all";
  onTestFinished(() => {
    sheet.media = "print";
  });
}
/** The fill of the chosen segment lies beside its label rather than around it. */
function fillChosenSegment(container: Element) {
  const chosen = container.querySelector<HTMLElement>("label[data-active]")!;
  chosen.style.backgroundColor = getComputedStyle(container.querySelector(".aq-segment-mark")!).backgroundColor;
}
afterEach(() => {
  print("after");
  localStorage.clear();
});

let actions: ReturnType<typeof useAquarelle>;
function Reader() {
  const current = useAquarelle();
  useLayoutEffect(() => {
    actions = current;
  });
  return <output>{current.appearance}</output>;
}
const reported = () => document.querySelector("output")!.textContent;

test("a dark page takes the light scheme while it prints, and the reader's choice does not change", async () => {
  await render(<Reader />, { defaultAppearance: "dark" });
  print("before");
  // The browser copies the page as soon as the event returns.
  expect(scheme()).toBe("light");
  expect(reported()).toBe("dark");
  print("after");
  expect([scheme(), reported()]).toEqual(["dark", "dark"]);
  expect(localStorage).toHaveLength(0);
});

test("the light scheme holds until printing ends, and a choice made meanwhile then applies", async () => {
  await render(<Reader />, { defaultAppearance: "light" });
  print("before");
  // Mantine writes the attribute itself when the system scheme or the choice changes.
  actions.setAppearance("dark");
  await expect.poll(reported).toBe("dark");
  await expect.poll(scheme).toBe("light");
  print("after");
  expect(scheme()).toBe("dark");
  actions.setAppearance("light");
  await expect.poll(reported).toBe("light");
  await new Promise(requestAnimationFrame);
  expect(scheme()).toBe("light");
});

test("Mantine's own components print readable text on their light surfaces", async () => {
  const { container } = await render(
    <>
      <Pagination total={5} defaultValue={2} />
      <SegmentedControl aria-label="View" data={["List", "Map", "Table"]} />
    </>,
    { appearance: "dark" },
  );
  print("before");
  const texts = Array.from(container.querySelectorAll("button, label")).filter((element) =>
    element.textContent!.trim(),
  );
  expect(texts.length).toBeGreaterThan(7);
  fillChosenSegment(container);
  // The labels fade on the screen. The print style stops that on paper.
  for (const text of texts)
    await expect.poll(() => measure(text).rest, { message: text.textContent! }).toBeGreaterThanOrEqual(4.5);
  const page = getComputedStyle(document.body).backgroundColor;
  expect(page).toBe("rgb(249, 248, 246)");
});

test("a provider that leaves during printing takes its listeners along", async () => {
  const { unmount } = await render(<Reader />, { defaultAppearance: "dark" });
  print("before");
  await unmount();
  html.setAttribute("data-mantine-color-scheme", "dark");
  await new Promise(requestAnimationFrame);
  expect(scheme()).toBe("dark");
  html.setAttribute("data-mantine-color-scheme", "light");
  print("after");
  expect(scheme()).toBe("light");
});

test("without the print events, the print style still gives dark markup the light colors", async () => {
  const border = "#8a8f99";
  const options = { accent: "rose", appearance: "dark", colors: { light: { border } } } as const;
  await render(null, options);
  const light = colorVariables("rose", "light", { border });
  const names = Object.keys(light);
  expect(colors(names)).toEqual(colorVariables("rose", "dark"));
  applyPrintStyle();
  expect(colors(names)).toEqual(light);
  expect(getComputedStyle(html).colorScheme).toBe("light");
  // Colors that fade over from dark would print halfway.
  const button = document.body.appendChild(document.createElement("button"));
  button.style.transition = "color 1s";
  onTestFinished(() => button.remove());
  expect(getComputedStyle(button).transitionProperty).toBe("none");
});

test("without the print events, components keep readable text on their printed surfaces", async () => {
  const { container } = await render(
    <>
      {pairs(tones).map(({ name, ...props }) => (
        <div key={name}>
          <Badge {...props} className="text" data-case={`Badge ${name}`}>
            Late
          </Badge>
          <Alert {...props}>
            <span data-case={`Alert ${name}`} data-message>
              Two rows have no date.
            </span>
          </Alert>
        </div>
      ))}
      {pairs(accents).map(({ name, ...props }) => (
        <Badge key={name} {...props} className="text" data-case={`Badge ${name}`}>
          Late
        </Badge>
      ))}
      <Badge variant="dot" className="text" data-case="Badge dot">
        Late
      </Badge>
      <Pagination
        total={3}
        defaultValue={2}
        getControlProps={(page) => ({ className: "text", "data-case": `Page ${page}` })}
      />
      <SegmentedControl aria-label="View" data={["List", "Map", "Table"]} />
    </>,
    { appearance: "dark" },
  );
  applyPrintStyle();
  fillChosenSegment(container);
  for (const label of container.querySelectorAll(".aq-segment-label"))
    label.setAttribute("data-case", `Segment ${label.textContent}`);
  expect(scheme()).toBe("dark");
  for (const parts of [".text", "[data-message]", ".aq-segment-label"]) expect.soft(failures(parts), parts).toEqual([]);
});
