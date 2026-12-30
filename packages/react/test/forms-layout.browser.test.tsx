import "../src/styles/styles.css";
import "../src/forms/styles.css";
import { beforeEach, expect, test } from "vitest";
import { page } from "vitest/browser";

import { AsyncChoice, DateRange, ErrorSummary, FormSection } from "../src/forms/index.js";
import { TextInput } from "../src/index.js";
import { part } from "./dates.js";
import { applyMedia } from "./media.js";
import { render } from "./render.js";

function Survey() {
  return (
    <div style={{ padding: 16 }}>
      <FormSection title="Survey details" description="Use local dates.">
        <TextInput label="Survey name" />
        <DateRange label="Sampling period" id="survey" />
        <AsyncChoice
          label="Station"
          labels={{ search: "Find a station" }}
          load={async () => [
            { value: "north", label: "North Jetty" },
            { value: "south", label: "South Pier" },
          ]}
        />
      </FormSection>
    </div>
  );
}
const box = (text: string) => page.getByText(text, { exact: true }).element().getBoundingClientRect();
const field = (label: string) => page.getByLabelText(label, { exact: true }).element().getBoundingClientRect();
const style = (text: string) => getComputedStyle(page.getByText(text, { exact: true }).element());
function token(name: string) {
  const probe = document.body.appendChild(document.createElement("div"));
  probe.style.fontSize = `var(${name})`;
  const size = getComputedStyle(probe).fontSize;
  probe.remove();
  return size;
}

beforeEach(async () => {
  await page.viewport(1280, 800);
});

for (const width of [1280, 560, 320]) {
  test(`fields of every kind share their edges and heights at ${width}px`, async () => {
    await page.viewport(width, 800);
    await render(<Survey />);
    await expect.element(page.getByRole("radio", { name: "South Pier" })).toBeVisible();

    const name = field("Survey name");
    const dates = page.getByRole("spinbutton").first().element().closest(".aq-input")!.getBoundingClientRect();
    for (const edge of ["left", "right", "height"] as const)
      expect(Math.abs(dates[edge] - name[edge])).toBeLessThanOrEqual(1);
    expect(dates.top - box("Sampling period").bottom).toBeCloseTo(name.top - box("Survey name").bottom, 0);

    expect(box("Station").bottom).toBeLessThan(box("Find a station").top);
    expect(Math.abs(field("Find a station").width - name.width)).toBeLessThanOrEqual(1);
  });
}

test("the search, count and choices sit closer together than separate fields", async () => {
  await render(<Survey />);
  const list = page.getByRole("radiogroup");
  await expect.element(list).toBeVisible();
  const body = list.element().parentElement!;
  const space = () => getComputedStyle(body).rowGap;
  expect(space()).toBe(token("--aq-space-xs"));
  expect(space()).toBe(getComputedStyle(list.element()).rowGap);
  const top = list.element().getBoundingClientRect().top;
  await page.getByText("South Pier").click();
  await expect.element(page.getByRole("button", { name: "Clear selection" })).toBeVisible();
  expect(list.element().getBoundingClientRect().top).toBeCloseTo(top, 0);
});

test("the space under a section title is the margin of its legend in every engine", async () => {
  await render(<Survey />);
  const gap = box("Use local dates.").top - box("Survey details").bottom;
  expect(Math.abs(gap - Number.parseFloat(style("Survey details").marginBottom))).toBeLessThanOrEqual(2);
});

test("section titles, group labels and the labels inside a group form three levels", async () => {
  await render(<Survey />);
  expect(style("Survey details").fontSize).toBe(token("--aq-h3-size"));
  const reference = style("Survey name");
  for (const group of ["Sampling period", "Station"]) {
    expect(style(group).fontSize).toBe(reference.fontSize);
    expect(style(group).fontWeight).toBe(reference.fontWeight);
    expect(style(group).lineHeight).toBe(reference.lineHeight);
  }
  const nested = style("Find a station");
  expect(nested.fontSize).toBe(reference.fontSize);
  expect(Number(nested.fontWeight)).toBeLessThan(Number(reference.fontWeight));
});

test("field groups keep their role, name and public ID", async () => {
  await render(<Survey />);
  for (const name of ["Survey details", "Sampling period", "Station"])
    await expect.element(page.getByRole("group", { name, exact: true })).toBeInTheDocument();
  await expect.element(part("From month")).toHaveAttribute("id", "survey");
  await expect.element(part("Through month")).toHaveAttribute("id", "survey-end");
  const ids = Array.from(document.querySelectorAll("[id]"), ({ id }) => id);
  expect(new Set(ids).size).toBe(ids.length);
});

test("the bullet of an error stays beside its first line on touch, and each link has room for a finger", async () => {
  await page.viewport(320, 700);
  await render(
    <ErrorSummary
      errors={[
        { id: "files", message: "Wait for every one of the uploads to finish before you save." },
        { id: "name", message: "Enter a name." },
      ]}
    />,
  );
  applyMedia(/pointer: coarse/, ".aq-errors");
  const link = page.getByRole("link").first().element() as HTMLElement;
  const line = parseFloat(getComputedStyle(link).lineHeight);
  const { top, height, left } = link.getBoundingClientRect();
  expect(height).toBeGreaterThanOrEqual(line + 44);
  // No property tells where a browser draws the bullet, so look for it. Nothing else is left of the link.
  const item = link.closest("li")!;
  link.style.visibility = "hidden";
  const shot = await page.elementLocator(item.closest("section")!).screenshot({ save: false });
  const image = new Image();
  image.src = "data:image/png;base64," + shot;
  await image.decode();
  const frame = item.closest("section")!.getBoundingClientRect();
  const scale = image.width / frame.width;
  const context = new OffscreenCanvas(image.width, image.height).getContext("2d")!;
  context.drawImage(image, 0, 0);
  const pixel = (x: number, y: number) => context.getImageData(x * scale, y * scale, 1, 1).data.join();
  const ground = pixel(5, height);
  const rows: number[] = [];
  for (let y = top - frame.top; y < top - frame.top + height; y++)
    for (let x = 5; x < left - frame.left; x++) if (pixel(x, y) !== ground) rows.push(y);
  expect(rows.length).toBeGreaterThan(4);
  const bullet = rows.reduce((sum, y) => sum + y, 0) / rows.length + frame.top;
  const first = top + parseFloat(getComputedStyle(link).paddingTop) + line / 2;
  expect(Math.abs(bullet - first)).toBeLessThan(line / 2);
});
