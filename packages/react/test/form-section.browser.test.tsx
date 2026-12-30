import "../src/styles/styles.css";
import "../src/forms/styles.css";
import { expect, test } from "vitest";
import { page } from "vitest/browser";

import { FormSection } from "../src/forms/index.js";
import { Title } from "../src/index.js";
import { render } from "./render.js";

test("a section title is a heading at the level the page asks for and still names its group", async () => {
  await render(
    <>
      <FormSection title="Survey details" order={2} description="Use local dates.">
        <input aria-label="Name" />
      </FormSection>
      <FormSection title="Contact" order={3}>
        <input aria-label="Email" />
      </FormSection>
    </>,
  );
  await expect.element(page.getByRole("heading", { name: "Survey details", level: 2 })).toBeVisible();
  await expect.element(page.getByRole("heading", { name: "Contact", level: 3 })).toBeVisible();
  await expect
    .element(page.getByRole("group", { name: "Survey details", exact: true }))
    .toHaveAccessibleDescription("Use local dates.");
  await expect.element(page.getByRole("group", { name: "Contact", exact: true })).toBeVisible();
});

test("a section without a level keeps a plain legend that looks the same", async () => {
  await render(
    <>
      <FormSection title="Plain">Fields</FormSection>
      <FormSection title="Heading" order={5}>
        Fields
      </FormSection>
    </>,
  );
  expect(page.getByRole("heading").elements()).toHaveLength(1);
  const [plain, heading] = ["Plain", "Heading"].map((text) => page.getByText(text, { exact: true }).element());
  const look = (element: Element) => {
    const { font, letterSpacing, color, marginBlock } = getComputedStyle(element);
    return { font, letterSpacing, color, marginBlock };
  };
  const { marginBlock, ...text } = look(heading!);
  expect(marginBlock).toBe("0px");
  expect(look(plain!)).toMatchObject(text);
  const height = (element: Element) => element.closest("legend")!.getBoundingClientRect().height;
  expect(height(heading!)).toBe(height(plain!));
});

test("a section title has the type of a third heading, also in scripts that need their own spacing", async () => {
  await render(
    <>
      {["en", "ja", "ar"].map((lang) => (
        <div key={lang} lang={lang}>
          <Title order={3}>{lang} title</Title>
          <FormSection title={`${lang} plain`}>Fields</FormSection>
          <FormSection title={`${lang} heading`} order={3}>
            Fields
          </FormSection>
          <FormSection title={<span lang={lang}>{lang} words</span>}>Fields</FormSection>
        </div>
      ))}
    </>,
  );
  const spacing = (text: string) => getComputedStyle(page.getByText(text, { exact: true }).element()).letterSpacing;
  expect(parseFloat(spacing("en title"))).toBeLessThan(0);
  for (const lang of ["en", "ja", "ar"])
    for (const kind of ["plain", "heading", "words"])
      expect.soft(spacing(`${lang} ${kind}`), `${lang} ${kind}`).toBe(spacing(`${lang} title`));
});

test("a section description reads as help beside its fields", async () => {
  await render(
    <>
      <FormSection title="Survey details" description="Use local dates.">
        Fields
      </FormSection>
      <span style={{ color: "var(--aq-text-muted)" }}>Muted</span>
    </>,
  );
  const description = getComputedStyle(page.getByText("Use local dates.").element());
  expect(description.fontSize).toBe("14px");
  expect(description.color).toBe(getComputedStyle(page.getByText("Muted").element()).color);
});
