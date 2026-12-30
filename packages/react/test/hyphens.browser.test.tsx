import { beforeEach, expect, test } from "vitest";
import { page } from "vitest/browser";

import "../src/forms/styles.css";
import "../src/workspace/styles.css";
import { FormSection } from "../src/forms/index.js";
import { Code, EmptyState, Kbd, Modal, Title } from "../src/index.js";
import { AppShell } from "../src/workspace/index.js";
import { render } from "./render.js";

const limit = "18 6 6";
const supported = CSS.supports("hyphenate-limit-chars", limit);
const style = (selector: string) => getComputedStyle(document.querySelector(selector)!);
/** The number of characters on the first line. */
function firstLine(element: Element) {
  const text = element.firstChild as Text;
  const range = document.createRange();
  const top = (index: number) => {
    range.setStart(text, index);
    range.setEnd(text, index + 1);
    return range.getBoundingClientRect().top;
  };
  let index = 1;
  while (index < text.length && top(index) - top(0) < 10) index++;
  return index;
}

beforeEach(() => page.viewport(375, 800));

test("only an engine that can spare short words hyphenates titles and navigation", async () => {
  await page.viewport(1000, 800);
  const dialog = { opened: true, onClose: () => {}, transitionProps: { duration: 0 } };
  await render(
    <>
      <Title>Stations</Title>
      <EmptyState title="No stations" order={2} className="empty">
        Add one.
      </EmptyState>
      <Modal {...dialog} title="Review" />
      <FormSection title="Details">Fields</FormSection>
      <AppShell sidebar={<a href="#map">Map</a>}>Text</AppShell>
    </>,
  );
  for (const selector of [".aq-title", ".empty > h2", "h2.aq-dialog-title", "legend", ".aq-rail"]) {
    expect.soft(style(selector).hyphens, selector).toBe(supported ? "auto" : "manual");
    // Some engines leave out the last number when it repeats.
    if (supported)
      expect.soft(style(selector).getPropertyValue("hyphenate-limit-chars"), selector).toMatch(/^18 6( 6)?$/);
  }
});

test("strings that are read letter by letter gain no hyphen inside a title", async () => {
  await render(
    <Title lang="en">
      Restore <bdi className="aq-identifier">observations-international</bdi> with <Kbd>Ctrl</Kbd> and{" "}
      <Code>internationalization</Code> or <code className="native">internationalization</code>, <kbd>Shift</kbd> and{" "}
      <samp>internationalization</samp>
    </Title>,
  );
  for (const selector of [".aq-identifier", ".aq-key", ".aq-code", ".native", "kbd:not([class])", "samp"])
    expect.soft(style(selector).hyphens, selector).toBe("manual");
});

test("a long German title breaks between its parts and stays inside a phone", async () => {
  await render(
    <main style={{ inlineSize: 290 }}>
      <Title lang="de">Benutzerkontoeinstellungen</Title>
      <Title lang="de" className="plain" style={{ hyphens: "manual" }}>
        Benutzerkontoeinstellungen
      </Title>
    </main>,
  );
  const [title, plain] = Array.from(document.querySelectorAll("h1"));
  expect(title!.scrollWidth).toBeLessThanOrEqual(290);
  expect(firstLine(plain!)).toBeGreaterThan(14);
  // Only macOS always has a dictionary. Without one the word breaks where it did before.
  if (supported && navigator.platform.startsWith("Mac")) expect(firstLine(title!)).toBeLessThan(firstLine(plain!));
});

test("an English title of ordinary words wraps as before", async () => {
  const text = "Observations and recommendations from the northern monitoring stations";
  await render(
    <main style={{ inlineSize: 343 }}>
      <Title lang="en">{text}</Title>
      <Title lang="en" style={{ hyphens: "manual" }}>
        {text}
      </Title>
    </main>,
  );
  const [auto, manual] = Array.from(document.querySelectorAll("h1"));
  expect(firstLine(auto!)).toBe(firstLine(manual!));
  expect(auto!.offsetHeight).toBe(manual!.offsetHeight);
});
