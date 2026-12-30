import "../src/styles/styles.css";
import "../src/forms/styles.css";
import type { ReactNode } from "react";
import { expect, test } from "vitest";
import { page } from "vitest/browser";

import {
  AsyncChoice,
  DateField,
  DateRange,
  ErrorSummary,
  FormSection,
  SaveBar,
  UploadQueue,
} from "../src/forms/index.js";
import {
  Alert,
  Checkbox,
  Fieldset,
  Menu,
  Popover,
  Radio,
  Select,
  Stepper,
  Switch,
  Table,
  TextInput,
  type StepperProps,
} from "../src/index.js";
import { all } from "./contrast.js";
import { instant, render } from "./render.js";

const german = "Rechtsschutzversicherungsgesellschaften";
const identifier = "arn:aws:s3:::stationrecordsofnorthjettyandeastpierandsouthin";
const upload = async () => {};
const steps = (word: string, orientation: NonNullable<StepperProps["orientation"]>) => (
  <Stepper active={0} orientation={orientation}>
    <Stepper.Step label={word} description={word} />
    <Stepper.Step label={word} />
  </Stepper>
);
const cases: Record<string, (word: string) => ReactNode> = {
  ErrorSummary: (word) => <ErrorSummary title={word} errors={[{ id: "station", message: word }]} />,
  FormSection: (word) => (
    <FormSection title={word} description={word}>
      <TextInput label={word} description={word} error={word} />
    </FormSection>
  ),
  DateField: (word) => <DateField label={word} description={word} error={word} />,
  DateRange: (word) => <DateRange label={word} description={word} labels={{ start: word, end: word }} />,
  AsyncChoice: (word) => (
    <AsyncChoice
      label={word}
      description={word}
      error={word}
      defaultValue="other"
      getChoiceLabel={() => word}
      defaultChoices={[{ value: "north", label: word }]}
      load={() => new Promise(() => {})}
    />
  ),
  UploadQueue: (word) => <UploadQueue label={word} upload={upload} labels={{ add: word }} />,
  SaveBar: (word) => <SaveBar status={word} />,
  TextInput: (word) => <TextInput label={word} description={word} error={word} />,
  Fieldset: (word) => <Fieldset legend={word} />,
  Checkbox: (word) => <Checkbox label={word} description={word} error={word} />,
  Radio: (word) => <Radio label={word} description={word} />,
  Switch: (word) => <Switch label={word} description={word} />,
  Alert: (word) => (
    <Alert title={word} withCloseButton>
      {word}
    </Alert>
  ),
  Menu: (word) => (
    <Menu opened {...instant}>
      <Menu.Target>
        <button type="button">Actions</button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label>{word}</Menu.Label>
        <Menu.Item leftSection="+">{word}</Menu.Item>
      </Menu.Dropdown>
    </Menu>
  ),
  Select: (word) => <Select label="Station" data={[word]} defaultDropdownOpened />,
  "horizontal Stepper": (word) => steps(word, "horizontal"),
  "vertical Stepper": (word) => steps(word, "vertical"),
};

for (const [width, word] of [
  [320, german],
  [375, identifier],
] as const)
  test(`a long word stays inside its part at ${width}px`, async () => {
    await page.viewport(width, 700);
    const { rerender } = await render(null);
    for (const [name, example] of Object.entries(cases)) {
      await rerender(<div style={{ padding: 8 }}>{example(word)}</div>);
      if (name === "Menu") await expect.element(page.getByRole("menuitem")).toBeVisible();
      if (name === "Select") await expect.element(page.getByRole("option")).toBeVisible();
      const { scrollWidth, clientWidth } = document.documentElement;
      expect.soft(scrollWidth, name).toBe(clientWidth);
      // An alert and a list cut off what does not fit, so the page does not grow.
      for (const part of all(".aq-alert *, .aq-options-panel *:not(svg, svg *)"))
        expect.soft(part.scrollWidth, name + " " + part.className).toBeLessThanOrEqual(part.clientWidth);
    }
  });

test("a table around controls gives a column room for its longest word", async () => {
  await page.viewport(320, 700);
  await render(
    <Table>
      <Table.Tbody>
        <Table.Tr>
          <Table.Td>
            <Switch label="Published" />
          </Table.Td>
          <Table.Td>
            {"Tide, wind and photos of the northern jetty before and after the winter storms. ".repeat(4)}
          </Table.Td>
        </Table.Tr>
      </Table.Tbody>
    </Table>,
  );
  const label = page.getByText("Published").element();
  expect(label.getClientRects()).toHaveLength(1);
  expect(label.getBoundingClientRect().height).toBeLessThan(30);
});

test("a popover with a paragraph stays on a narrow page", async () => {
  await page.viewport(320, 700);
  await render(
    <Popover opened {...instant}>
      <Popover.Target>
        <button type="button">Details</button>
      </Popover.Target>
      <Popover.Dropdown>{"Tide, wind and photos of the northern jetty. ".repeat(4)}</Popover.Dropdown>
    </Popover>,
  );
  await expect.element(page.getByRole("dialog")).toBeVisible();
  await expect.poll(() => page.getByRole("dialog").element().getBoundingClientRect().left).toBeGreaterThanOrEqual(0);
  expect(document.documentElement.scrollWidth).toBe(320);
});
