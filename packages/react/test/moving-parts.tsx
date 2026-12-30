import { useState } from "react";
import { expect, onTestFinished } from "vitest";
import { commands } from "vitest/browser";

import {
  Accordion,
  ActionIcon,
  Burger,
  Button,
  Checkbox,
  Chip,
  CloseButton,
  Indicator,
  Loader,
  Modal,
  NavLink,
  Pagination,
  Progress,
  Radio,
  RangeSlider,
  Rating,
  RingProgress,
  ScrollArea,
  SegmentedControl,
  Skeleton,
  Slider,
  Spoiler,
  Stepper,
  Switch,
  Tabs,
  TextInput,
} from "../src/index.js";
import { Disclosure } from "../src/motion/index.js";
import { all } from "./contrast.js";

import "../src/motion/styles.css";

/** Ask for normal motion until the test ends. The test browsers start with reduced motion. */
export async function allowSystemMotion() {
  onTestFinished(() => commands.motion("reduce"));
  await commands.motion("no-preference");
  expect(matchMedia("(prefers-reduced-motion: reduce)").matches).toBe(false);
}

const items = ["Tide", "Wind"].map((name) => (
  <Accordion.Item key={name} value={name}>
    <Accordion.Control>{name}</Accordion.Control>
    <Accordion.Panel>Calm</Accordion.Panel>
  </Accordion.Item>
));

/** Every component of the main entry with a part that Mantine animates. */
export function MovingParts() {
  const [step, choose] = useState(1);
  return (
    <>
      <Button>Save</Button>
      <Button loading>Saving</Button>
      <ActionIcon aria-label="Add">+</ActionIcon>
      <ActionIcon aria-label="Adding" loading />
      <CloseButton />
      <Burger opened aria-label="Menu" />
      <TextInput label="Station" />
      <Checkbox label="Sand" defaultChecked />
      <Checkbox.Indicator checked />
      <Radio label="Reef" defaultChecked />
      <Radio.Indicator checked />
      <Switch label="Alerts" onLabel="On" defaultChecked />
      <Chip defaultChecked>Kelp</Chip>
      <Slider aria-label="Depth" defaultValue={40} />
      <RangeSlider thumbFromLabel="From" thumbToLabel="To" defaultValue={[20, 60]} />
      <Rating defaultValue={3} />
      <SegmentedControl aria-label="View" data={["List", "Map"]} />
      <Pagination total={3} />
      <Stepper active={step} onStepClick={choose}>
        <Stepper.Step label="Choose" />
        <Stepper.Step label="Review" />
      </Stepper>
      <Stepper active={1} orientation="vertical">
        <Stepper.Step label="Measure" />
        <Stepper.Step label="Send" />
      </Stepper>
      <Tabs defaultValue="log">
        <Tabs.List>
          <Tabs.Tab value="log">Log</Tabs.Tab>
          <Tabs.Tab value="map">Map</Tabs.Tab>
        </Tabs.List>
      </Tabs>
      {(["default", "contained", "filled", "separated"] as const).map((variant) => (
        <Accordion key={variant} variant={variant} defaultValue="Tide">
          {items}
        </Accordion>
      ))}
      <NavLink href="#coast" label="Coast" defaultOpened>
        <NavLink href="#reef" label="Reef" />
      </NavLink>
      <Spoiler maxHeight={20} showLabel="More" hideLabel="Less">
        <div style={{ blockSize: 90 }}>Notes</div>
      </Spoiler>
      <Progress value={40} aria-label="Upload" />
      <Progress value={40} orientation="vertical" h={40} aria-label="Level" />
      <RingProgress sections={[{ value: 40 }]} />
      <Progress indeterminate aria-label="Count" />
      <RingProgress indeterminate aria-label="Sum" />
      <Skeleton h={20} />
      <Loader />
      <Indicator processing>
        <span>Tide</span>
      </Indicator>
      <ScrollArea h={40} w={80} type="always">
        <div style={{ blockSize: 200, inlineSize: 200 }}>Records</div>
      </ScrollArea>
      <Disclosure label="Details">Calm</Disclosure>
      <Modal opened onClose={() => {}} title="Notes">
        Calm
      </Modal>
    </>
  );
}

export interface Part {
  name: string;
  durations: string[];
  curves: string[];
  animation: string;
  /** Mantine wrote the transition on the element, for a part that comes and goes. */
  inline: boolean;
}
/** What each element on the page, and each box it generates, does over time. */
export const parts = (): Part[] =>
  all("body *").flatMap((element) =>
    [undefined, "::before", "::after"].flatMap((box) => {
      const style = getComputedStyle(element, box);
      if (box && style.content === "none") return [];
      // Commas also separate the values inside a curve.
      const curves = style.transitionTimingFunction.split(/, (?![^(]*\))/);
      const lengths = style.transitionDuration.split(", ");
      const timed = (_: string, index: number) => lengths[index % lengths.length] !== "0s";
      const moving = style.transitionProperty !== "none";
      return [
        {
          name: (element.getAttribute("class") ?? element.tagName).replaceAll(/\bm_\w+ ?/g, "") + (box ?? ""),
          durations: moving ? lengths.filter(timed) : [],
          curves: moving ? curves.filter(timed) : [],
          animation: style.animationName,
          inline: !box && element instanceof HTMLElement && element.style.transitionProperty !== "",
        },
      ];
    }),
  );
