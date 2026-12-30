import { expect, test } from "vitest";

import { DataTable } from "../src/data/index.js";
import {
  Accordion,
  AccordionControl,
  AccordionItem,
  ActionIcon,
  Anchor,
  Breadcrumbs,
  Button,
  Checkbox,
  Chip,
  CloseButton,
  Fieldset,
  NavLink,
  Pagination,
  Radio,
  RangeSlider,
  SegmentedControl,
  Select,
  Slider,
  Stepper,
  StepperStep,
  Switch,
  Tabs,
  TabsList,
  TabsTab,
  TextInput,
} from "../src/index.js";
import { all } from "./contrast.js";
import { render } from "./render.js";

import "../src/data/styles.css";

const cursors = (selector: string) => {
  expect(all(selector).length, selector).toBeGreaterThan(0);
  return [...new Set(all(selector).map((element) => getComputedStyle(element).cursor))];
};
const controls = (disabled = false) => (
  <>
    <Button disabled={disabled}>Save</Button>
    <ActionIcon aria-label="Add" disabled={disabled}>
      +
    </ActionIcon>
    <CloseButton disabled={disabled} />
    <Tabs defaultValue="log">
      <TabsList>
        <TabsTab value="log" disabled={disabled}>
          Log
        </TabsTab>
      </TabsList>
    </Tabs>
    <Accordion>
      <AccordionItem value="tide">
        <AccordionControl disabled={disabled}>Tide</AccordionControl>
      </AccordionItem>
    </Accordion>
    <Pagination total={2} disabled={disabled} />
    <SegmentedControl aria-label="View" data={["List", "Map"]} disabled={disabled} />
    <Chip disabled={disabled}>Sand</Chip>
    <Checkbox label="Wind" disabled={disabled} />
    <Radio label="Coast" disabled={disabled} />
    <Switch label="Alerts" disabled={disabled} />
    <Slider aria-label="Depth" defaultValue={4} marks={[{ value: 20, label: "Reef" }]} disabled={disabled} />
    <RangeSlider thumbFromLabel="From" thumbToLabel="To" disabled={disabled} />
  </>
);
// The label of a chip, a switch or an option is what the pointer is over.
const parts = [".aq-button", ".aq-action", ".aq-close", ".aq-tab", ".aq-accordion-control", ".aq-page"];
const sliders = [".aq-slider-track", ".aq-slider-thumb", ".mantine-Slider-markLabel"];
const labels = [".aq-segment-label", ".aq-chip", ".aq-choice", ".aq-switch-track"];

test("every link and control shows the pointer", async () => {
  await render(
    <>
      {controls()}
      <Anchor href="#tide">Tide</Anchor>
      <Breadcrumbs>
        <Anchor href="#log">Log</Anchor>
      </Breadcrumbs>
      <NavLink href="#reef" label="Reef" />
      <Select label="Region" data-testid="region" data={["Coast"]} />
      <Stepper>
        <StepperStep label="Choose" />
      </Stepper>
      <DataTable
        caption="Stations"
        rows={[{ name: "Reef" }]}
        columns={[{ id: "name", label: "Station", value: (row) => row.name, sortable: true }]}
        getId={(row) => row.name}
        rowLabel={(row) => "Select " + row.name}
      />
    </>,
  );
  for (const part of [...parts, ...labels, ...sliders, "a[href]", "thead button"])
    expect.soft(cursors(`${part}:not(:disabled, [data-disabled])`), part).toEqual(["pointer"]);
  expect(cursors("[data-testid=region]")).toEqual(["pointer"]);
  expect(cursors(".mantine-Stepper-step")).toEqual(["pointer"]);
});

test("disabled controls, fields and steps that cannot be chosen keep their own cursors", async () => {
  await render(
    <>
      {controls(true)}
      <TextInput label="Station" data-testid="text" />
      <Stepper active={0}>
        <StepperStep label="Choose" />
      </Stepper>
    </>,
  );
  for (const part of [...parts, ...labels, ...sliders]) expect.soft(cursors(part), part).toEqual(["not-allowed"]);
  expect(cursors("[data-testid=text]")).toEqual(["text"]);
  expect(cursors(".mantine-Stepper-step")).toEqual(["default"]);
});

test("a slider in a disabled fieldset does not look usable", async () => {
  await render(
    <Fieldset disabled>
      <Slider aria-label="Depth" marks={[{ value: 20, label: "Reef" }]} />
    </Fieldset>,
  );
  for (const part of sliders) expect.soft(cursors(part), part).toEqual(["not-allowed"]);
});

test("an application can choose the arrow for its controls", async () => {
  await render(<Button>Save</Button>, { extendTheme: { cursorType: "default" } });
  expect(cursors(".aq-button")).toEqual(["default"]);
});
